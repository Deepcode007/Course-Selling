import { Suspense } from "react";
import { SignOutButton } from "@/modules/identity/auth-form";
import { requirePortalSession } from "@/modules/identity/session";

async function AdminDashboard()
{
    const { user } = await requirePortalSession("admin");

    return (
        <main className="portal-shell">
            <div className="portal-heading">
                <div>
                    <h1>Admin dashboard</h1>
                    <p className="muted">Signed in as {user.name}</p>
                </div>
                <SignOutButton portal="admin" />
            </div>
        </main>
    );
}

export default function DashboardPage()
{
    return (
        <Suspense fallback={<main className="portal-shell" aria-busy="true">Loading dashboard…</main>}>
            <AdminDashboard />
        </Suspense>
    );
}
