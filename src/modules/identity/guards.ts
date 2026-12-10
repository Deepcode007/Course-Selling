import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Database } from "@/db";
import { organisationMembers } from "@/db/schema/organisations";
import { getSafeCallbackUrl } from "@/lib/safe-redirect";
import { getCreatorApplication } from "@/modules/creator-onboarding/applications";
import { portals } from "./portals";

function activeSession<Session extends { user: { status?: string | null } }>(
    readSession: (requestHeaders: Headers) => Promise<Session | null>,
)
{
    return cache(async () => {
        const session = await readSession(await headers());
        return session?.user.status === "ACTIVE" ? session : null;
    });
}

export const getStudentSession = activeSession(async (headers) => {
    const { studentAuth } = await import("./auth/student");
    return studentAuth.api.getSession({ headers });
});

export const getCreatorSession = activeSession(async (headers) => {
    const { creatorAuth } = await import("./auth/creator");
    return creatorAuth.api.getSession({ headers });
});

export const getAdminSession = activeSession(async (headers) => {
    const { adminAuth } = await import("./auth/admin");
    return adminAuth.api.getSession({ headers });
});

export async function requireStudent(callbackUrl?: string)
{
    const session = await getStudentSession();
    if (!session) {
        const callback = callbackUrl && getSafeCallbackUrl(callbackUrl, "");
        redirect(callback ? `${portals.student.login}?callbackURL=${encodeURIComponent(callback)}` : portals.student.login);
    }
    return session;
}

export async function requireCreator()
{
    const session = await getCreatorSession();
    if (!session) redirect(portals.creator.login);
    return session;
}

export async function requireAdmin()
{
    const session = await getAdminSession();
    if (!session) redirect(portals.admin.login);
    return session;
}

export async function getCreatorOnboardingState(creatorUserId: string, database?: Pick<Database, "select">)
{
    const connection = database ?? (await import("@/db")).db;
    const [[member], application] = await Promise.all([
        connection.select({ id: organisationMembers.id })
            .from(organisationMembers)
            .where(and(eq(organisationMembers.creatorUserId, creatorUserId), eq(organisationMembers.status, "ACTIVE")))
            .limit(1),
        getCreatorApplication(creatorUserId, connection),
    ]);
    return { requiresOnboarding: !member, application };
}
