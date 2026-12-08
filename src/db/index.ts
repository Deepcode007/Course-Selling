import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEnv } from "../env";
import * as schema from "./schema";

const env = getEnv();

const globalForDb = globalThis as unknown as {
    pgClient: ReturnType<typeof postgres> | undefined;
};

const client =
    globalForDb.pgClient ??
    postgres(env.DATABASE_URL, {
        max: 10,
        prepare: false,
    });

if (env.NODE_ENV !== "production")
{
    globalForDb.pgClient = client;
}

export const db = drizzle(client, { schema });
export type Database = typeof db;
