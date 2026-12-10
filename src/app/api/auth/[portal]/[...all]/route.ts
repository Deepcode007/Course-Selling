import { getAuth } from "@/modules/identity/auth";
import { portalByName } from "@/modules/identity/portals";

async function handler(request: Request, context: RouteContext<"/api/auth/[portal]/[...all]">)
{
    const portal = portalByName((await context.params).portal);
    if (!portal) return new Response(null, { status: 404 });
    return getAuth(portal).handler(request);
}

export { handler as GET, handler as POST };
