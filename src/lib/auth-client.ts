"use client";

import { twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { portals } from "@/modules/identity/portals";

const baseURL = process.env.NEXT_PUBLIC_APP_URL;

export const studentAuthClient = createAuthClient({ baseURL, basePath: portals.student.basePath });
export const creatorAuthClient = createAuthClient({ baseURL, basePath: portals.creator.basePath });
export const adminAuthClient = createAuthClient({
    baseURL,
    basePath: portals.admin.basePath,
    plugins: [twoFactorClient()],
});
