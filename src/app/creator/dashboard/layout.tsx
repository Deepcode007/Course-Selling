import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/modules/identity/auth-form";
import { getCreatorOnboardingState, requireCreator } from "@/modules/identity/guards";

async function CreatorDashboard({ children }: LayoutProps<"/creator/dashboard">)
{
    const { user } = await requireCreator();
    const { requiresOnboarding } = await getCreatorOnboardingState(user.id);
    if (requiresOnboarding) redirect("/creator/onboarding");

    return (
        <main className="portal-shell portal-stack">
            <div className="portal-heading">
                <div>
                    <h1>Creator dashboard</h1>
                    <p className="muted">Signed in as {user.name}</p>
                </div>
                <SignOutButton portal="creator" />
            </div>
            {children}
        </main>
    );
}

export default function CreatorDashboardLayout(props: LayoutProps<"/creator/dashboard">)
{
    return (
        <Suspense fallback={<main className="portal-shell" aria-busy="true">Loading dashboard…</main>}>
            <CreatorDashboard {...props} />
        </Suspense>
    );
}
