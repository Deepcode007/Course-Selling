import type { Portal } from "../portals";
import { adminAuth } from "./admin";
import { creatorAuth } from "./creator";
import { studentAuth } from "./student";

export { adminAuth, creatorAuth, studentAuth };

const authByPortal = { student: studentAuth, creator: creatorAuth, admin: adminAuth };

export function getAuth<P extends Portal>(portal: P)
{
    return authByPortal[portal];
}
