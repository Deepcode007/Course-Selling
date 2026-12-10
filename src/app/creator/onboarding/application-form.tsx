"use client";

import { useActionState } from "react";
import { applyForStorefront } from "./actions";

export function ApplicationForm({ values }: {
    values?: { proposedOrgName: string; proposedOrgSlug: string; bio: string };
})
{
    const [error, action, pending] = useActionState(applyForStorefront, "");

    return (
        <form className="portal-form" action={action}>
            <label>
                Storefront name
                <input name="proposedOrgName" defaultValue={values?.proposedOrgName} maxLength={150} required />
            </label>
            <div className="portal-field">
                <label>
                    Storefront address
                    <input name="proposedOrgSlug" defaultValue={values?.proposedOrgSlug} maxLength={150} pattern="[a-z0-9]+(-[a-z0-9]+)*" aria-describedby="slug-hint" required />
                </label>
                <span className="muted" id="slug-hint">Use lowercase letters, numbers, and hyphens.</span>
            </div>
            <label>
                What do you teach?
                <textarea name="bio" defaultValue={values?.bio} rows={5} maxLength={5000} required />
            </label>
            {error && <p role="alert" className="form-error">{error}</p>}
            <button type="submit" className="portal-button" disabled={pending}>
                {pending ? "Submitting…" : "Submit application"}
            </button>
        </form>
    );
}
