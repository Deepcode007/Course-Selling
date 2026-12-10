import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listPublicCreators } from "@/modules/courses/catalog";
import { PublicHeader } from "./public-header";

async function CreatorDirectory()
{
    await connection();
    const creators = await listPublicCreators();

    if (creators.length === 0) return <p className="muted">Creator storefronts will appear here once they’re approved.</p>;

    return (
        <ul className="portal-grid">
            {creators.map((creator) => (
                <li className="portal-card" key={creator.slug}>
                    <h3><Link className="text-link" href={`/creators/${encodeURIComponent(creator.slug)}`}>{creator.name}</Link></h3>
                    {creator.description && <p className="muted">{creator.description}</p>}
                </li>
            ))}
        </ul>
    );
}

export default function Home()
{
    return (
        <>
            <PublicHeader />
            <main className="portal-shell">
                <section className="portal-hero">
                    <h1>Find your next course</h1>
                    <p className="muted">Explore creator storefronts and keep all your courses in one learning library.</p>
                    <div className="portal-actions">
                        <Link className="portal-button" href="/student/signup">Create a student account</Link>
                        <Link className="portal-button secondary" href="/student/login">Sign in</Link>
                    </div>
                </section>
                <section className="portal-stack" aria-labelledby="creators-title">
                    <h2 id="creators-title">Explore creators</h2>
                    <Suspense fallback={<p className="muted" aria-busy="true">Loading creators…</p>}>
                        <CreatorDirectory />
                    </Suspense>
                </section>
            </main>
        </>
    );
}
