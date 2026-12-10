import Link from "next/link";
import { Suspense } from "react";
import { getCreatorApplication } from "@/modules/creator-onboarding/applications";
import { SignOutButton } from "@/modules/identity/auth-form";
import { requirePortalSession } from "@/modules/identity/session";
import { ApplicationForm } from "./application-form";

async function CreatorOnboarding()
{
    const { user } = await requirePortalSession("creator");
    const application = await getCreatorApplication(user.id);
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
