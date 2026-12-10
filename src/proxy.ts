import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import { portalByName, portals } from "@/modules/identity/portals";

export function proxy(request: NextRequest)
{
    const portal = portalByName(request.nextUrl.pathname.split("/")[1]);
    if (portal && !getSessionCookie(request, { cookiePrefix: portals[portal].cookiePrefix })) {
        return NextResponse.redirect(new URL(portals[portal].login, request.url));
    }
    return NextResponse.next();
}

export const config = {
    matcher: ["/student/learning/:path*", "/creator/onboarding/:path*", "/admin/dashboard/:path*"],
};
