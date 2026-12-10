import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { courses, creatorApplications, organisations } from "@/db/schema";

export async function listPublicCreators()
{
    return db.select({
        name: organisations.name,
        slug: organisations.slug,
        description: organisations.description,
    })
        .from(organisations)
        .innerJoin(creatorApplications, eq(creatorApplications.id, organisations.applicationId))
        .where(and(eq(organisations.status, "ACTIVE"), eq(creatorApplications.status, "APPROVED")))
        .orderBy(asc(organisations.name));
}

export async function getPublicCreator(slug: string)
{
    const [creator] = await db.select({
        id: organisations.id,
        name: organisations.name,
        description: organisations.description,
    })
        .from(organisations)
        .innerJoin(creatorApplications, eq(creatorApplications.id, organisations.applicationId))
        .where(and(
            eq(organisations.slug, slug),
            eq(organisations.status, "ACTIVE"),
            eq(creatorApplications.status, "APPROVED"),
        ));
    if (!creator) return null;

    const catalog = await db.select({
        id: courses.id,
        title: courses.title,
        subtitle: courses.subtitle,
    })
        .from(courses)
        .where(and(
            eq(courses.organisationId, creator.id),
            eq(courses.status, "PUBLISHED"),
            eq(courses.visibility, "PUBLIC"),
        ))
        .orderBy(asc(courses.title));

    return { ...creator, catalog };
}
