import { toNextJsHandler } from "better-auth/next-js";
import { creatorAuth } from "@/modules/identity/auth/creator";

export const { GET, POST } = toNextJsHandler(creatorAuth);
