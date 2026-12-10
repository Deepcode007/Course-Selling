export const portals = {
    student: {
        basePath: "/api/auth/student",
        cookiePrefix: "course-student",
        login: "/student/login",
        home: "/student/learning",
    },
    creator: {
        basePath: "/api/auth/creator",
        cookiePrefix: "course-creator",
        login: "/creator/login",
        home: "/creator/onboarding",
    },
    admin: {
        basePath: "/api/auth/admin",
        cookiePrefix: "course-admin",
        login: "/admin/login",
        home: "/admin/dashboard",
    },
} as const;

export type Portal = keyof typeof portals;

export function portalByName(name: string): Portal | undefined
{
    return Object.hasOwn(portals, name) ? (name as Portal) : undefined;
}

export function studentDestination(value: string | undefined)
{
    return value && /^\/creators\/[\w-]{1,150}$/.test(value) ? value : portals.student.home;
}
