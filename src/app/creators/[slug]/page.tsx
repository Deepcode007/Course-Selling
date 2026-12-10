import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PublicHeader } from "@/app/public-header";
import { getPublicCreator } from "@/modules/courses/catalog";
import { readPortalSession } from "@/modules/identity/session";

async function CreatorStorefront({ params }: PageProps<"/creators/[slug]">)
{
    const { slug } = await params;
    const creator = await getPublicCreator(slug);
    if (!creator) notFound();

    const session = await readPortalSession("student");
    const returnQuery = `?next=${encodeURIComponent(`/creators/${slug}`)}`;
    return (
        <main className="portal-shell">
            <section className="portal-hero">
                <h1>{creator.name}</h1>
                {creator.description && <p className="muted">{creator.description}</p>}
                <div className="portal-actions">
                    {session ? (
                        <Link className="portal-button" href="/student/learning">My learning</Link>
                    ) : (
                        <>
                            <Link className="portal-button" href={`/student/signup${returnQuery}`}>Create a student account</Link>
                            <Link className="portal-button secondary" href={`/student/login${returnQuery}`}>Student sign in</Link>
                        </>
                    )}
                </div>
            </section>
            <section className="portal-stack" aria-labelledby="courses-title">
                <h2 id="courses-title">Courses</h2>
                {creator.catalog.length ? (
                    <ul className="portal-grid">
                        {creator.catalog.map((course) => (
                            <li className="portal-card" key={course.id}>
                                <h3>{course.title}</h3>
                                {course.subtitle && <p className="muted">{course.subtitle}</p>}
                            </li>
                        ))}
                    </ul>
                ) : <p className="muted">This creator hasn’t published any courses yet.</p>}
            </section>
        </main>
    );
}

export default function CreatorPage(props: PageProps<"/creators/[slug]">)
{
    return (
        <>
            <PublicHeader />
            <Suspense fallback={<main className="portal-shell" aria-busy="true">Loading storefront…</main>}>
                <CreatorStorefront {...props} />
            </Suspense>
        </>
    );
}
