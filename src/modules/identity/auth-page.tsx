import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getAuthEnv } from "@/env";
import { getSafeCallbackUrl } from "@/lib/safe-redirect";
import { AuthForm } from "./auth-form";
import { getAdminSession, getCreatorSession, getStudentSession } from "./guards";
import { portals } from "./portals";

const portalNames = { student: "Student", creator: "Creator", admin: "Admin" };
const readSession = { student: getStudentSession, creator: getCreatorSession, admin: getAdminSession };

type AuthPageProps =
    | { portal: "student"; mode: "login" | "signup"; callbackUrl: Promise<string | string[] | undefined> }
    | { portal: "creator"; mode: "login" | "signup" }
    | { portal: "admin"; mode: "login" };

async function AuthPageContent(props: AuthPageProps)
{
    const { portal, mode } = props;
    const signup = mode === "signup";
    const callbackUrl = props.portal === "student" ? await props.callbackUrl : undefined;
    const safeCallback = getSafeCallbackUrl(typeof callbackUrl === "string" ? callbackUrl : undefined, "");
    const destination = portal === "student"
        ? safeCallback || portals.student.home
        : portals[portal].home;

    if (await readSession[portal]()) redirect(destination);

    const returnQuery = safeCallback ? `?callbackURL=${encodeURIComponent(safeCallback)}` : "";
    const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = getAuthEnv();
    const showGoogle = portal === "student" && Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);

    return (
        <main className="portal-shell auth-shell">
            {portal !== "admin" && <Link className="brand-link" href="/">Course Platform</Link>}
            <section className="portal-card" aria-labelledby="auth-title">
                <h1 id="auth-title">{portalNames[portal]} {signup ? "sign up" : "sign in"}</h1>
                {portal === "student" && <p className="muted">Use one account across every creator.</p>}
                {portal === "creator" && signup && <p className="muted">Create an account to apply for a creator storefront.</p>}
                <AuthForm portal={portal} mode={mode} destination={destination} showGoogle={showGoogle} />
                {portal !== "admin" && (
                    <p className="muted">
                        {signup ? "Already have an account? " : "New here? "}
                        <Link className="text-link" href={(signup ? portals[portal].login : portals[portal].signup) + returnQuery}>
                            {signup ? "Sign in" : "Create an account"}
                        </Link>
                    </p>
                )}
            </section>
        </main>
    );
}

export function AuthPage(props: AuthPageProps)
{
    return (
        <Suspense fallback={<main className="portal-shell auth-shell" aria-busy="true">Loading…</main>}>
            <AuthPageContent {...props} />
        </Suspense>
    );
}
