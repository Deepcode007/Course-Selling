import Link from "next/link";
import { Suspense } from "react";
import { PublicHeader } from "@/app/public-header";
import { formatWalletBalance, listStudentWallets } from "@/modules/finance/student-wallet";
import { SignOutButton } from "@/modules/identity/auth-form";
import { requirePortalSession } from "@/modules/identity/session";
import { listStudentCourses } from "@/modules/learning/library";

async function StudentLibrary()
{
    const { user } = await requirePortalSession("student");
    const [courses, wallets] = await Promise.all([listStudentCourses(user.id), listStudentWallets(user.id)]);

    return (
        <main className="portal-shell portal-stack">
            <div className="portal-heading">
                <div>
                    <h1>My learning</h1>
                    <p className="muted">Signed in as {user.name}</p>
                </div>
                <SignOutButton portal="student" />
            </div>
            <section className="portal-card" aria-labelledby="wallet-title">
                <h2 id="wallet-title">Wallet balance</h2>
                {wallets.map((wallet) => <p key={wallet.currency}>{formatWalletBalance(wallet.balance, wallet.currency)}</p>)}
            </section>
            <section className="portal-stack" aria-labelledby="library-title">
                <h2 id="library-title">Your courses</h2>
                {courses.length ? (
                    <ul className="portal-grid">
                        {courses.map((course) => (
                            <li className="portal-card" key={course.id}>
                                <h3>{course.title}</h3>
                                <p className="muted">{course.creator}{course.status === "COMPLETED" && " · Completed"}</p>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <p className="muted">Your courses will appear here after you enrol. <Link className="text-link" href="/">Explore creators</Link></p>
                )}
            </section>
        </main>
    );
}

export default function LearningPage()
{
    return (
        <>
            <PublicHeader />
            <Suspense fallback={<main className="portal-shell" aria-busy="true">Loading your library…</main>}>
                <StudentLibrary />
            </Suspense>
        </>
    );
}
