import type { Portal } from "@/modules/identity/portals";

export type AuthEmail = {
    portal: Exclude<Portal, "admin">;
    kind: "verification" | "password-reset";
    to: string;
    url: string;
};

export type AuthEmailSender = (email: AuthEmail) => Promise<void>;

export const sendAuthEmail: AuthEmailSender = async ({ portal, kind, url }) => {
    if (process.env.NODE_ENV === "production") {
        console.warn(`[${portal}] No sender configured for ${kind} email.`);
    } else if (process.env.NODE_ENV !== "test") {
        console.info(`[${portal}] ${kind} email`, url);
    }
};
