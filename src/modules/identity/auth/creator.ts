import { db } from "@/db";
import { getAuthEnv } from "@/env";
import { createCreatorAuth } from "./factory";

export const creatorAuth = createCreatorAuth({ database: db, env: getAuthEnv() });
