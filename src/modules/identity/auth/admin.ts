import { db } from "@/db";
import { getAuthEnv } from "@/env";
import { createAdminAuth } from "./factory";

export const adminAuth = createAdminAuth({ database: db, env: getAuthEnv() });
