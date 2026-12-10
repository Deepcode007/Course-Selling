import { randomUUID } from "node:crypto";
import { expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";
import { getCreatorOnboardingState } from "../guards";

const { creatorApplications, creatorUsers, organisationMembers, organisations, roles } = schema;

test("creator dashboard access requires an active membership", async () => {
    const databaseUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
    if (!databaseUrl || !URL.canParse(databaseUrl)) throw new Error("Set TEST_DATABASE_URL to a migrated test database.");
    const url = new URL(databaseUrl);
    if (!process.env.TEST_DATABASE_URL && !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
        throw new Error("Set TEST_DATABASE_URL to a migrated test database.");
    }
    const client = postgres(url.href, { max: 1, prepare: false });
    const database = drizzle(client, { schema });
    const rollbackFixture = Symbol("rollback onboarding fixture");

    try {
        await database.transaction(async (tx) => {
            const slug = `guard-test-${randomUUID()}`;
            const name = "Creator guard fixture";
            const [user] = await tx.insert(creatorUsers).values({ email: `${slug}@example.test`, fullName: name }).returning();
            expect(await getCreatorOnboardingState(user.id, tx)).toEqual({ requiresOnboarding: true, application: undefined });

            const applicationFields = { creatorUserId: user.id, proposedOrgName: name, proposedOrgSlug: slug, bio: name };
            await tx.insert(creatorApplications).values({ ...applicationFields, status: "REJECTED", createdAt: new Date(0) });
            const [application] = await tx.insert(creatorApplications).values({ ...applicationFields, status: "APPROVED" }).returning();
            expect(await getCreatorOnboardingState(user.id, tx)).toMatchObject({ requiresOnboarding: true, application: { id: application.id } });

            const [organisation] = await tx.insert(organisations).values({ applicationId: application.id, ownerUserId: user.id, slug, name }).returning();
            const [role] = await tx.insert(roles).values({ organisationId: organisation.id, slug: "owner", name: "Owner" }).returning();
            const [member] = await tx.insert(organisationMembers).values({
                organisationId: organisation.id,
                creatorUserId: user.id,
                roleId: role.id,
                status: "SUSPENDED",
            }).returning();
            expect((await getCreatorOnboardingState(user.id, tx)).requiresOnboarding).toBe(true);

            await tx.update(organisationMembers).set({ status: "ACTIVE" }).where(eq(organisationMembers.id, member.id));
            expect((await getCreatorOnboardingState(user.id, tx)).requiresOnboarding).toBe(false);
            throw rollbackFixture;
        });
    } catch (error) {
        if (error !== rollbackFixture) throw error;
    } finally {
        await client.end();
    }
});
