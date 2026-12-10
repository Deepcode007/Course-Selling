"use client";

import { createAuthClient } from "better-auth/react";
import { type Portal, portals } from "./portals";

const clients: Partial<Record<Portal, ReturnType<typeof createAuthClient>>> = {};

export function getAuthClient(portal: Portal)
{
    return (clients[portal] ??= createAuthClient({
        baseURL: process.env.NEXT_PUBLIC_APP_URL,
        basePath: portals[portal].basePath,
    }));
}
