import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";
import { type Portal, portals } from "./portals";

export async function readPortalSession(portal: Portal)
{
    const requestHeaders = await headers();
    const session = await getAuth(portal).api.getSession({ headers: requestHeaders });
    return session?.user.status === "ACTIVE" ? session : null;
}

export async function requirePortalSession(portal: Portal)
{
    const session = await readPortalSession(portal);
    if (!session) redirect(portals[portal].login);
    return session;
}
