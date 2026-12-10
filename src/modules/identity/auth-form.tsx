"use client";

import { type FormEvent, useState } from "react";
import { adminAuthClient, creatorAuthClient, studentAuthClient } from "@/lib/auth-client";
import { type Portal, portals } from "./portals";

const clients = { student: studentAuthClient, creator: creatorAuthClient, admin: adminAuthClient };

export function AuthForm({
    portal, mode, destination, showGoogle,
}: {
    portal: Portal;
    mode: "login" | "signup";
    destination: string;
    showGoogle: boolean;
})
{
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);
    const [needsTwoFactor, setNeedsTwoFactor] = useState(false);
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
            const client = clients[portal];
            const result = needsTwoFactor
                ? await adminAuthClient.twoFactor.verifyTotp({ code: String(fields.get("code")).trim() })
                : signup
                    ? await client.signUp.email({ email, password, name: String(fields.get("name")).trim(), callbackURL: destination })
                    : await client.signIn.email({ email, password, rememberMe: portal !== "admin", callbackURL: destination });

            if (result.error) {
                setError(result.error.message ?? "Authentication failed. Try again.");
                return;
            }
            if (portal === "admin" && result.data && "twoFactorRedirect" in result.data && result.data.twoFactorRedirect) {
                setNeedsTwoFactor(true);
                return;
            }

            window.location.assign(destination);
        } catch {
            setError("Could not reach the server. Try again.");
        } finally {
            setPending(false);
        }
    }

    async function signInWithGoogle()
    {
        setPending(true);
        setError("");
        try {
            const { error } = await studentAuthClient.signIn.social({ provider: "google", callbackURL: destination });
            if (error) setError(error.message ?? "Google sign-in failed. Try again.");
        } catch {
            setError("Could not reach the server. Try again.");
        } finally {
            setPending(false);
        }
    }

    if (needsTwoFactor) {
        return (
            <form className="portal-form" method="post" onSubmit={submit} aria-busy={pending}>
                <label>
                    Authenticator code
                    <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required />
                </label>
                {error && <p className="form-error" role="alert">{error}</p>}
                <button type="submit" className="portal-button" disabled={pending}>
                    {pending ? "Verifying…" : "Verify code"}
                </button>
            </form>
        );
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
            {showGoogle && (
                <button type="button" className="portal-button secondary" disabled={pending} onClick={signInWithGoogle}>
                    Continue with Google
                </button>
            )}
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
            const result = await clients[portal].signOut();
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
