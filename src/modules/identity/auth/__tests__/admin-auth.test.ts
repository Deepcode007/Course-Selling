import { afterAll, expect, test } from "bun:test";
import { and, eq } from "drizzle-orm";
import { adminAccounts, adminUsers } from "@/db/schema";
import { seedAdmin } from "@/db/seed";
import { createTestAuth } from "./test-auth";

const { admin, database, withUserFixture, close } = createTestAuth();
afterAll(close);

test("admin public signup is rejected", async () => {
    await withUserFixture(async (body) => {
        const response = await admin.api.signUpEmail({ body, asResponse: true });
        expect(response.status).toBe(400);
        expect(await database.$count(adminUsers, eq(adminUsers.email, body.email))).toBe(0);
    });
});

test("an admin signs in with its stored seed credential", async () => {
    await withUserFixture(async (body) => {
        await seedAdmin(database, body);
        const [user] = await database.select().from(adminUsers).where(eq(adminUsers.email, body.email));
        expect(user).toMatchObject({ emailVerified: true, status: "ACTIVE", twoFactorEnabled: false });
        const [account] = await database.select({ accountId: adminAccounts.accountId })
            .from(adminAccounts).where(and(eq(adminAccounts.userId, user.id), eq(adminAccounts.providerId, "credential")));
        expect(account.accountId).toBe(user.id);

        const session = await admin.api.signInEmail({ body: { email: body.email, password: body.password } });
        expect(session.user.id).toBe(user.id);
    });
});
