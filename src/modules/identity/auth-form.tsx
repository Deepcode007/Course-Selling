"use client";

import { type FormEvent, useState } from "react";
import { getAuthClient } from "./auth-client";
import { type Portal, portals } from "./portals";

export function AuthForm({
    portal, mode, destination,
}: {
    portal: Portal;
    mode: "login" | "signup";
    destination: string;
})
{
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);
    const signup = mode === "signup";

    async function submit(event: FormEvent<HTMLFormElement>)
    {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const email = String(fields.get("email")).trim();
        const password = String(fields.get("password"));
        setPending(true);
        setError("");

        try {
            const client = getAuthClient(portal);
            const result = signup
                ? await client.signUp.email({ email, password, name: String(fields.get("name")).trim() })
                : await client.signIn.email({ email, password, rememberMe: portal !== "admin" });

            if (result.error) {
                setError(result.error.message ?? "Authentication failed. Try again.");
                return;
            }

            window.location.assign(destination);
        } catch {
            setError("Could not reach the server. Try again.");
        } finally {
            setPending(false);
        }
    }

    return (
        <form className="portal-form" method="post" onSubmit={submit} aria-busy={pending}>
            {signup && (
                <label>
                    Full name
                    <input name="name" autoComplete="name" maxLength={150} required />
                </label>
            )}
            <label>
                Email address
                <input name="email" type="email" autoComplete="email" maxLength={255} required />
            </label>
            <div className="portal-field">
                <label>
                    Password
                    <input
                        name="password"
                        type="password"
                        autoComplete={signup ? "new-password" : "current-password"}
                        minLength={signup ? 8 : undefined}
                        maxLength={128}
                        aria-describedby={signup ? "password-hint" : undefined}
                        required
                    />
                </label>
                {signup && <span className="muted" id="password-hint">Use at least 8 characters.</span>}
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" className="portal-button" disabled={pending}>
                {pending ? "Please wait…" : signup ? "Create account" : "Sign in"}
            </button>
        </form>
    );
}

export function SignOutButton({ portal }: { portal: Portal })
{
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);

    async function signOut()
    {
        setPending(true);
        setError("");
        try {
            const result = await getAuthClient(portal).signOut();
            if (result.error) {
                setError("Could not sign out. Try again.");
                return;
            }
            window.location.assign(portals[portal].login);
        } catch {
            setError("Could not reach the server. Try again.");
        } finally {
            setPending(false);
        }
    }

    return (
        <div>
            <button type="button" className="portal-button secondary" onClick={signOut} disabled={pending}>
                {pending ? "Signing out…" : "Sign out"}
            </button>
            {error && <p className="form-error" role="alert">{error}</p>}
        </div>
    );
}
