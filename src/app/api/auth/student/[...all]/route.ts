import { toNextJsHandler } from "better-auth/next-js";
import { studentAuth } from "@/modules/identity/auth/student";

export const { GET, POST } = toNextJsHandler(studentAuth);
