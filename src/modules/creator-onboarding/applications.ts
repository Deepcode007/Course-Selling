import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db";
import { creatorApplications, creatorUsers } from "@/db/schema";

export const applicationFields = z.object({
    proposedOrgName: z.string().trim().min(1).max(150),
    proposedOrgSlug: z.string().trim().max(150).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    bio: z.string().trim().min(1).max(5000),
});

export async function getCreatorApplication(creatorId: string, database: Pick<Database, "select">)
{
    const applications = await database.select()
        .from(creatorApplications)
        .where(eq(creatorApplications.creatorUserId, creatorId))
        .orderBy(desc(creatorApplications.createdAt), desc(creatorApplications.id))
        .limit(1);
    return applications.at(0);
}

export async function submitApplication(creatorId: string, fields: z.infer<typeof applicationFields>)
{
    const { db } = await import("@/db");
    return db.transaction(async (tx) => {
        // Serialize submissions by the same creator before checking for an open application.
        const [creator] = await tx.select({ id: creatorUsers.id })
            .from(creatorUsers)
            .where(and(eq(creatorUsers.id, creatorId), eq(creatorUsers.status, "ACTIVE")))
            .for("update");
        if (!creator) return false;

        const [latest] = await tx.select({
            id: creatorApplications.id,
            status: creatorApplications.status,
        })
            .from(creatorApplications)
            .where(eq(creatorApplications.creatorUserId, creator.id))
            .orderBy(desc(creatorApplications.createdAt), desc(creatorApplications.id))
            .limit(1)
            .for("update");

        const submission = { ...fields, status: "PENDING" as const, submittedAt: new Date(), decidedAt: null };
        if (latest) {
            if (latest.status !== "DRAFT" && latest.status !== "NEEDS_CHANGES") return false;
            await tx.update(creatorApplications).set(submission).where(eq(creatorApplications.id, latest.id));
        } else {
            await tx.insert(creatorApplications).values({ ...submission, creatorUserId: creator.id });
        }
        return true;
    });
}
