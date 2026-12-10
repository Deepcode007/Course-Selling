import { afterAll, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { adminSessions, adminUsers, creatorSessions, creatorUsers, financialAccounts, studentSessions, studentUsers } from "@/db/schema";
import { seedAdmin } from "@/db/seed";
import { createTestAuth } from "./test-auth";

const { student, creator, admin, database, withUserFixture, close } = createTestAuth();
afterAll(close);

test("student signup provisions one active INR wallet", async () => {
    await withUserFixture(async (body) => {
        const { user } = await student.api.signUpEmail({ body });
        const wallets = await database.select({
            accountType: financialAccounts.accountType,
            currency: financialAccounts.currency,
            status: financialAccounts.status,
        }).from(financialAccounts).where(eq(financialAccounts.studentUserId, user.id));
        expect(wallets).toEqual([{ accountType: "STUDENT_WALLET", currency: "INR", status: "ACTIVE" }]);
    });
});

const portals = [
    { portal: "student", auth: student, users: studentUsers, sessions: studentSessions },
    { portal: "creator", auth: creator, users: creatorUsers, sessions: creatorSessions },
    { portal: "admin", auth: admin, users: adminUsers, sessions: adminSessions },
] as const;

for (const { portal, auth, users, sessions } of portals) {
    for (const status of ["SUSPENDED", "DELETED"] as const) {
        test(`${status} ${portal} users cannot create new sessions`, async () => {
            await withUserFixture(async (body) => {
                if (portal === "admin") await seedAdmin(database, body);
                else await auth.api.signUpEmail({ body });

                const [user] = await database.update(users).set({ status })
                    .where(eq(users.email, body.email)).returning({ id: users.id });
                await database.delete(sessions).where(eq(sessions.userId, user.id));

                const response = await auth.api.signInEmail({ body: { email: body.email, password: body.password }, asResponse: true });
                expect(response.status).toBe(403);
                expect(await response.json()).toMatchObject({ message: "Account is not active" });
                expect(await database.$count(sessions, eq(sessions.userId, user.id))).toBe(0);
            });
        });
    }
}
