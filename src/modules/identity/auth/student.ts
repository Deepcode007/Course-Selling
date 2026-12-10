import { db } from "@/db";
import { getAuthEnv } from "@/env";
import { createStudentAuth } from "./factory";

export const studentAuth = createStudentAuth({ database: db, env: getAuthEnv() });
