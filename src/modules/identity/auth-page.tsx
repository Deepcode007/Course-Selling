import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "./auth-form";
import { portals, studentDestination } from "./portals";
import { readPortalSession } from "./session";

const portalNames = { student: "Student", creator: "Creator", admin: "Admin" };

type AuthPageProps =
    | { portal: "student"; mode: "login" | "signup"; next: Promise<string | string[] | undefined> }
    | { portal: "creator"; mode: "login" | "signup" }
    | { portal: "admin"; mode: "login" };

async function AuthPageContent(props: AuthPageProps)
{
    const { portal, mode } = props;
    const signup = mode === "signup";
    const next = props.portal === "student" ? await props.next : undefined;
    const destination = portal === "student"
        ? studentDestination(typeof next === "string" ? next : undefined)
        : portals[portal].home;

    if (await readPortalSession(portal)) redirect(destination);

    const otherRoute = signup ? portals[portal].login : `/${portal}/signup`;
    const returnQuery = portal === "student" && destination !== portals.student.home
        ? `?next=${encodeURIComponent(destination)}`
        : "";

    return (
        <main className="portal-shell auth-shell">
            {portal !== "admin" && <Link className="brand-link" href="/">Course Platform</Link>}
            <section className="portal-card" aria-labelledby="auth-title">
                <h1 id="auth-title">{portalNames[portal]} {signup ? "sign up" : "sign in"}</h1>
                {portal === "student" && <p className="muted">Use one account across every creator.</p>}
                {portal === "creator" && signup && <p className="muted">Create an account to apply for a creator storefront.</p>}
                <AuthForm portal={portal} mode={mode} destination={destination} />
                {portal !== "admin" && (
                    <p className="muted">
                        {signup ? "Already have an account? " : "New here? "}
                        <Link className="text-link" href={otherRoute + returnQuery}>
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
