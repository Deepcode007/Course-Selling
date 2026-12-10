import { betterAuth, type BetterAuthOptions, type BetterAuthPlugin, type DBFieldAttribute } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins/two-factor";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db";
import { financialAccounts } from "@/db/schema/finance";
import {
    adminAccounts, adminAuthRateLimits, adminSessions, adminTwoFactors, adminUsers, adminVerifications,
    creatorAccounts, creatorAuthRateLimits, creatorSessions, creatorUsers, creatorVerifications,
    studentAccounts, studentAuthRateLimits, studentSessions, studentUsers, studentVerifications,
} from "@/db/schema/identity";
import type { AuthEnv } from "@/env";
import { sendAuthEmail, type AuthEmailSender } from "@/lib/email";
import { type Portal, portals } from "../portals";

const schemaByPortal = {
    student: {
        user: studentUsers,
        account: studentAccounts,
        session: studentSessions,
        verification: studentVerifications,
        rateLimit: studentAuthRateLimits,
    },
    creator: {
        user: creatorUsers,
        account: creatorAccounts,
        session: creatorSessions,
        verification: creatorVerifications,
        rateLimit: creatorAuthRateLimits,
    },
    admin: {
        user: adminUsers,
        account: adminAccounts,
        session: adminSessions,
        verification: adminVerifications,
        rateLimit: adminAuthRateLimits,
        twoFactor: adminTwoFactors,
    },
};

type AuthDependencies = {
    database: Database;
    env: AuthEnv;
    emailSender?: AuthEmailSender;
    logger?: BetterAuthOptions["logger"];
};

function createPortalAuth<Fields extends Record<string, DBFieldAttribute>, Plugins extends BetterAuthPlugin[]>(
    portal: Portal,
    { database, env, emailSender = sendAuthEmail, logger }: AuthDependencies,
    fields: Fields,
    ...plugins: Plugins
)
{
    const { basePath, cookiePrefix } = portals[portal];
    const schema = schemaByPortal[portal];
    const secrets = {
        student: env.STUDENT_AUTH_SECRET,
        creator: env.CREATOR_AUTH_SECRET,
        admin: env.ADMIN_AUTH_SECRET,
    };
    const isAdmin = portal === "admin";
    const expiresIn = (isAdmin ? 12 : 7 * 24) * 60 * 60;
    const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = env;
    const authPlugins: [...Plugins, ReturnType<typeof nextCookies>] = [...plugins, nextCookies()];

    return betterAuth({
        logger,
        baseURL: env.BETTER_AUTH_URL,
        basePath,
        secret: secrets[portal],
        database: drizzleAdapter(database, { provider: "pg", schema, transaction: true }),
        advanced: { cookiePrefix, database: { generateId: "uuid", joins: true } },
        rateLimit: { storage: "database" },
        plugins: authPlugins,
        emailAndPassword: {
            enabled: true,
            disableSignUp: isAdmin,
            minPasswordLength: isAdmin ? 12 : 8,
            sendResetPassword: portal === "admin" ? undefined : async ({ user, url }) => {
                await emailSender({ portal, kind: "password-reset", to: user.email, url });
            },
        },
        emailVerification: portal === "admin" ? undefined : {
            sendOnSignUp: true,
            sendVerificationEmail: async ({ user, url }) => {
                await emailSender({ portal, kind: "verification", to: user.email, url });
            },
        },
        socialProviders: !isAdmin && clientId && clientSecret ? { google: { clientId, clientSecret } } : undefined,
        user: {
            fields: { name: "fullName", image: "avatarUrl" },
            additionalFields: {
                status: { type: "string", required: false, input: false, defaultValue: "ACTIVE" } as const,
                ...fields,
            },
        },
        session: { expiresIn, disableSessionRefresh: true },
        databaseHooks: {
            user: {
                create: {
                    before: async (user) => {
                        const name = user.name.trim();
                        if (!name || name.length > 150 || user.email.length > 255) {
                            throw new APIError("BAD_REQUEST", { message: "Enter a valid name and email address." });
                        }
                        return { data: { ...user, name } };
                    },
                    after: portal === "student" ? async ({ id }) => {
                        // The insert trigger covers transactional creation and existing-wallet repair in migration 0005.
                        await database.insert(financialAccounts)
                            .values({ studentUserId: id, accountType: "STUDENT_WALLET", currency: "INR", status: "ACTIVE" })
                            .onConflictDoNothing();
                    } : undefined,
                },
                update: {
                    before: async (user) => {
                        if (user.name === undefined) return;
                        const name = user.name.trim();
                        if (!name || name.length > 150) {
                            throw new APIError("BAD_REQUEST", { message: "Enter a name between 1 and 150 characters." });
                        }
                        return { data: { ...user, name } };
                    },
                },
            },
            session: {
                create: {
                    before: async (session, context) => {
                        // The endpoint's adapter can see a user inserted in the signup transaction.
                        const user = context
                            ? await context.context.internalAdapter.findUserById(session.userId)
                            : (await database.select({ status: schema.user.status }).from(schema.user)
                                .where(eq(schema.user.id, session.userId)).limit(1))[0];
                        if (!user || !("status" in user) || user.status !== "ACTIVE") {
                            throw new APIError("FORBIDDEN", { message: "Account is not active" });
                        }
                        if (isAdmin) {
                            // BetterAuth gives non-remembered sessions a one-day expiry by default.
                            return { data: { expiresAt: new Date(session.createdAt.getTime() + expiresIn * 1000) } };
                        }
                    },
                },
            },
        },
    });
}

export function createStudentAuth<Plugins extends BetterAuthPlugin[]>(dependencies: AuthDependencies, ...plugins: Plugins)
{
    return createPortalAuth("student", dependencies, {}, ...plugins);
}

export function createCreatorAuth<Plugins extends BetterAuthPlugin[]>(dependencies: AuthDependencies, ...plugins: Plugins)
{
    return createPortalAuth("creator", dependencies, {
        phone: { type: "string", input: true, required: false, validator: { input: z.string().max(30) } },
    }, ...plugins);
}

export function createAdminAuth<Plugins extends BetterAuthPlugin[]>(dependencies: AuthDependencies, ...plugins: Plugins)
{
    return createPortalAuth("admin", dependencies, {}, twoFactor({
        issuer: "CoursePlatform Admin",
        schema: { twoFactor: { modelName: "twoFactor" } },
    }), ...plugins);
}
