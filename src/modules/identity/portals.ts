export const portals = {
    student: {
        basePath: "/api/auth/student",
        cookiePrefix: "student_auth",
        login: "/login",
        signup: "/signup",
        home: "/student/learning",
    },
    creator: {
        basePath: "/api/auth/creator",
        cookiePrefix: "creator_auth",
        login: "/creator/login",
        signup: "/creator/signup",
        home: "/creator/dashboard",
    },
    admin: {
        basePath: "/api/auth/admin",
        cookiePrefix: "admin_auth",
        login: "/admin/login",
        home: "/admin/dashboard",
    },
} as const;

export type Portal = keyof typeof portals;

export function portalByName(name: string): Portal | undefined
{
    return Object.hasOwn(portals, name) ? (name as Portal) : undefined;
}
