import { toNextJsHandler } from "better-auth/next-js";
import { adminAuth } from "@/modules/identity/auth/admin";

export const { GET, POST } = toNextJsHandler(adminAuth);
