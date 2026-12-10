import Link from "next/link";

export function PublicHeader()
{
    return (
        <header className="public-header">
            <Link href="/" className="brand-link">Course Platform</Link>
            <nav aria-label="Main navigation">
                <Link href="/student/learning">My learning</Link>
                <Link href="/creator/onboarding">Teach here</Link>
            </nav>
        </header>
    );
}
