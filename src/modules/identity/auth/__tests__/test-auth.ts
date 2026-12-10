import { randomBytes, randomUUID } from "node:crypto";
import { testUtils } from "better-auth/plugins";
import { and, eq, inArray, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";
import { createAdminAuth, createCreatorAuth, createStudentAuth } from "../factory";

const {
    adminUsers, adminVerifications,
    creatorUsers, creatorVerifications,
    studentUsers, studentVerifications,
    financialAccounts,
} = schema;

const cleanupTables = [
    { user: studentUsers, verification: studentVerifications },
    { user: creatorUsers, verification: creatorVerifications },
    { user: adminUsers, verification: adminVerifications },
];

export function createTestAuth()
{
    const databaseUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
    if (!databaseUrl || !URL.canParse(databaseUrl)) throw new Error("Set TEST_DATABASE_URL to a migrated test database.");
    const url = new URL(databaseUrl);
    if (!process.env.TEST_DATABASE_URL && !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
        throw new Error("Set TEST_DATABASE_URL to a migrated test database.");
    }
    const client = postgres(url.href, { max: 4, prepare: false });
    const database = drizzle(client, { schema });

    const dependencies = {
        database,
        env: {
            BETTER_AUTH_URL: "http://localhost:3000",
            STUDENT_AUTH_SECRET: randomBytes(32).toString("hex"),
            CREATOR_AUTH_SECRET: randomBytes(32).toString("hex"),
            ADMIN_AUTH_SECRET: randomBytes(32).toString("hex"),
        },
        emailSender: async () => {},
        logger: { disabled: true },
    };

    async function withUserFixture(run: (user: { email: string; name: string; password: string }) => Promise<void>) {
        const email = `auth-test-${randomUUID()}@example.test`;
        const password = randomUUID();
        try {
            await run({ email, name: "Auth integration fixture", password });
        } finally {
            await database.transaction(async (tx) => {
                const studentIds = tx.select({ id: studentUsers.id }).from(studentUsers).where(eq(studentUsers.email, email));
                await tx.delete(financialAccounts).where(and(
                    eq(financialAccounts.accountType, "STUDENT_WALLET"),
                    inArray(financialAccounts.studentUserId, studentIds),
                ));
                for (const { user, verification } of cleanupTables) {
                    const userIds = tx.select({ id: sql<string>`${user.id}::text` }).from(user).where(eq(user.email, email));
                    await tx.delete(verification).where(or(
                        eq(verification.identifier, email),
                        inArray(verification.value, userIds),
                    ));
                    // This fixture owns the user. Auth accounts, sessions, and factors cascade.
                    await tx.delete(user).where(eq(user.email, email));
                }
            });
        }
    }

    return {
        student: createStudentAuth(dependencies, testUtils()),
        creator: createCreatorAuth(dependencies, testUtils()),
        admin: createAdminAuth(dependencies, testUtils()),
        database,
        withUserFixture,
        close: () => client.end(),
    };
}
