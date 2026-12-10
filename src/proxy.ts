import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import { getSafeCallbackUrl } from "@/lib/safe-redirect";
import { portalByName, portals } from "@/modules/identity/portals";

export function proxy(request: NextRequest)
{
    const { pathname, search } = request.nextUrl;
    const portal = portalByName(pathname.split("/")[1]);
    if (portal && !getSessionCookie(request, { cookiePrefix: portals[portal].cookiePrefix })) {
        const login = new URL(portals[portal].login, request.url);
        if (portal === "student") {
            login.searchParams.set("callbackURL", getSafeCallbackUrl(pathname + search, portals.student.home));
        }
        return NextResponse.redirect(login);
    }
    return NextResponse.next();
}

export const config = {
    matcher: ["/student/:path*", "/creator/dashboard/:path*", "/admin", "/admin/((?!login/?$).*)"],
};
