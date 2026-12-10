import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/modules/identity/auth-form";
import { getCreatorOnboardingState, requireCreator } from "@/modules/identity/guards";
import { ApplicationForm } from "./application-form";

async function CreatorOnboarding()
{
    const { user } = await requireCreator();
    const { application, requiresOnboarding } = await getCreatorOnboardingState(user.id);
    const editable = !application || application.status === "DRAFT" || application.status === "NEEDS_CHANGES";

    return (
        <main className="portal-shell portal-stack">
            <Link href="/" className="brand-link">Course Platform</Link>
            <div className="portal-heading">
                <div>
                    <h1>Creator onboarding</h1>
                    <p className="muted">Signed in as {user.name}</p>
                </div>
                <SignOutButton portal="creator" />
            </div>
            {!requiresOnboarding && <Link className="portal-button" href="/creator/dashboard">Go to dashboard</Link>}
            <section className="portal-card" aria-labelledby="application-title">
                <h2 id="application-title">{application?.proposedOrgName ?? "Apply for a storefront"}</h2>
                {application && <p className="muted">Status: {application.status.toLowerCase().replaceAll("_", " ")}</p>}
                {editable && <ApplicationForm values={application} />}
            </section>
        </main>
    );
}

export default function OnboardingPage()
{
    return (
        <Suspense fallback={<main className="portal-shell" aria-busy="true">Loading application…</main>}>
            <CreatorOnboarding />
        </Suspense>
    );
}
