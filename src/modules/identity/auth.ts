import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { db } from "@/db";
import {
    adminAuthAccounts, adminAuthRateLimits, adminSessions, adminUsers, adminVerifications,
    creatorAuthAccounts, creatorAuthRateLimits, creatorSessions, creatorUsers, creatorVerifications,
    studentAuthAccounts, studentAuthRateLimits, studentSessions, studentUsers, studentVerifications,
} from "@/db/schema/identity";
import { getAuthEnv } from "@/env";
import { type Portal, portals } from "./portals";

const schemas = {
    student: {
        user: studentUsers,
        account: studentAuthAccounts,
        session: studentSessions,
        verification: studentVerifications,
        rateLimit: studentAuthRateLimits,
    },
    creator: {
        user: creatorUsers,
        account: creatorAuthAccounts,
        session: creatorSessions,
        verification: creatorVerifications,
        rateLimit: creatorAuthRateLimits,
    },
    admin: {
        user: adminUsers,
        account: adminAuthAccounts,
        session: adminSessions,
        verification: adminVerifications,
        rateLimit: adminAuthRateLimits,
    },
};

function createPortalAuth(portal: Portal)
{
    const env = getAuthEnv();
    const secrets = {
        student: env.STUDENT_AUTH_SECRET,
        creator: env.CREATOR_AUTH_SECRET,
        admin: env.ADMIN_AUTH_SECRET,
    };
    const { basePath, cookiePrefix } = portals[portal];
    const isAdmin = portal === "admin";
    const expiresIn = (isAdmin ? 8 : 7 * 24) * 60 * 60;

    return betterAuth({
        baseURL: env.BETTER_AUTH_URL,
        basePath,
        secret: secrets[portal],
        database: drizzleAdapter(db, { provider: "pg", schema: schemas[portal], transaction: true }),
        advanced: { cookiePrefix, database: { generateId: "uuid" } },
        rateLimit: { storage: "database" },
        emailAndPassword: {
            enabled: true,
            disableSignUp: isAdmin,
            minPasswordLength: isAdmin ? 12 : 8,
        },
        user: {
            fields: { name: "fullName", image: "avatarUrl" },
            additionalFields: {
                status: { type: "string", required: false, input: false, defaultValue: "ACTIVE" },
            },
        },
        session: {
            expiresIn,
            disableSessionRefresh: true,
        },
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
                        const user = await context?.context.internalAdapter.findUserById(session.userId);
                        if (!user || !("status" in user) || user.status !== "ACTIVE") return false;
                        if (isAdmin) {
                            return { data: { expiresAt: new Date(session.createdAt.getTime() + expiresIn * 1000) } };
                        }
                    },
                },
            },
        },
    });
}

const authInstances: Partial<Record<Portal, ReturnType<typeof createPortalAuth>>> = {};

export function getAuth(portal: Portal)
{
    return (authInstances[portal] ??= createPortalAuth(portal));
}
