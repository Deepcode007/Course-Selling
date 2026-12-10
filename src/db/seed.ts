import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "./index";
import { adminAccounts, adminUsers, courseCategories, financialAccounts, permissions } from "./schema";

const adminSeedEnv = z.object({
    SEED_ADMIN_EMAIL: z.email().max(255).transform((email) => email.toLowerCase()),
    SEED_ADMIN_NAME: z.string().trim().min(1).max(150),
    SEED_ADMIN_PASSWORD: z.string().min(12).max(128),
});

export function seedAdmin(database: Database, { email, name, password }: {
    email: string;
    name: string;
    password: string;
})
{
    return database.transaction(async (tx) => {
        await tx.insert(adminUsers)
            .values({ email, fullName: name, emailVerified: true, status: "ACTIVE", twoFactorEnabled: false })
            .onConflictDoNothing({ target: adminUsers.email });

        const [admin] = await tx.select({ id: adminUsers.id, status: adminUsers.status })
            .from(adminUsers)
            .where(eq(adminUsers.email, email))
            .for("update");
        if (!admin) throw new Error("Seed admin row was not found");

        const [credential] = await tx.insert(adminAccounts)
            .values({ userId: admin.id, accountId: admin.id, providerId: "credential", password: await hashPassword(password) })
            .onConflictDoNothing({ target: [adminAccounts.providerId, adminAccounts.accountId] })
            .returning({ id: adminAccounts.id });

        // First-time provisioning also covers an active admin carried forward from the legacy schema.
        if (credential && admin.status === "ACTIVE") {
            await tx.update(adminUsers).set({ emailVerified: true }).where(eq(adminUsers.id, admin.id));
        }
    });
}

export const PERMISSIONS_CATALOG = [
    // Organisation
    {
        key: "org:view",
        module: "organisation",
        description: "View organisation profile and settings",
    },
    {
        key: "org:manage",
        module: "organisation",
        description: "Update organisation profile, branding, and settings",
    },

    // Team & RBAC
    {
        key: "team:view",
        module: "team",
        description: "View organisation members and pending invitations",
    },
    {
        key: "team:invite",
        module: "team",
        description: "Invite employees and assign organisation roles",
    },
    {
        key: "team:manage",
        module: "team",
        description: "Change member roles, suspend, or remove team members",
    },
    {
        key: "roles:manage",
        module: "team",
        description: "Create and edit custom organisation roles and permissions",
    },

    // Courses
    {
        key: "course:view",
        module: "courses",
        description: "View organisation draft and published courses",
    },
    {
        key: "course:create",
        module: "courses",
        description: "Create new courses under the organisation",
    },
    {
        key: "course:edit",
        module: "courses",
        description: "Edit course details, metadata, and pricing",
    },
    {
        key: "course:publish",
        module: "courses",
        description: "Publish/unpublish courses and toggle purchasing availability",
    },
    {
        key: "course:archive",
        module: "courses",
        description: "Archive courses to stop new enrolments",
    },
    {
        key: "course:assign_instructors",
        module: "courses",
        description: "Assign or remove instructors on organisation courses",
    },

    // Curriculum & Media
    {
        key: "lesson:edit",
        module: "lessons",
        description: "Create, reorder, and edit course sections and lessons",
    },
    {
        key: "lesson:delete",
        module: "lessons",
        description: "Remove sections, lessons, and lesson resources",
    },
    {
        key: "media:upload",
        module: "media",
        description: "Upload course videos, thumbnails, and downloadable resources",
    },

    // Students & Support
    {
        key: "student:view",
        module: "students",
        description: "View enrolled students and course progress",
    },
    {
        key: "student:communicate",
        module: "students",
        description: "Post course announcements and reply to student queries",
    },

    // Analytics & Finance
    {
        key: "analytics:view",
        module: "analytics",
        description: "View course engagement, conversion, and enrolment analytics",
    },
    {
        key: "finance:view",
        module: "finance",
        description: "View organisation sales, commission splits, and balances",
    },
    {
        key: "finance:payout",
        module: "finance",
        description: "Request payouts from available organisation earnings",
    },
] as const;

const STARTER_CATEGORIES = [
    {
        name: "Web Development",
        slug: "web-development",
        description: "Full-stack, frontend, and modern web engineering",
    },
    {
        name: "Backend & Systems",
        slug: "backend-and-systems",
        description: "Databases, distributed systems, APIs, and DevOps",
    },
    {
        name: "Data Science & AI",
        slug: "data-science-and-ai",
        description: "Machine learning, LLMs, and data engineering",
    },
    {
        name: "UI/UX & Design",
        slug: "ui-ux-and-design",
        description: "Product design, design systems, and prototyping",
    },
    {
        name: "Business & Marketing",
        slug: "business-and-marketing",
        description: "Product strategy, growth, and entrepreneurship",
    },
] as const;

async function seed()
{
    const { db } = await import("./index");
    const development = process.env.NODE_ENV !== "production";
    const {
        SEED_ADMIN_EMAIL: adminEmail,
        SEED_ADMIN_NAME: adminName,
        SEED_ADMIN_PASSWORD: adminPassword,
    } = adminSeedEnv.parse({
        SEED_ADMIN_EMAIL: process.env.SEED_ADMIN_EMAIL ?? (development ? "admin@courseplatform.local" : undefined),
        SEED_ADMIN_NAME: process.env.SEED_ADMIN_NAME ?? "Platform Super Admin",
        SEED_ADMIN_PASSWORD: process.env.SEED_ADMIN_PASSWORD ?? (development ? "CoursePlatformLocalDevelopmentOnly!" : undefined),
    });

    console.log("Seeding Course Platform database...");

    // 1. Seed global RBAC permissions catalog
    await db
        .insert(permissions)
        .values([...PERMISSIONS_CATALOG])
        .onConflictDoNothing({ target: permissions.key });
    console.log(`✔ Permissions catalog synced (${PERMISSIONS_CATALOG.length} keys)`);

    // 2. Seed system financial accounts (INR)
    // Omit target so PostgreSQL matches the partial unique index fin_acct_system_curr_uq
    await db
        .insert(financialAccounts)
        .values([
            {
                accountType: "PLATFORM_REVENUE",
                studentUserId: null,
                organisationId: null,
                currency: "INR",
                status: "ACTIVE",
            },
            {
                accountType: "PAYMENT_CLEARING",
                studentUserId: null,
                organisationId: null,
                currency: "INR",
                status: "ACTIVE",
            },
        ])
        .onConflictDoNothing();
    console.log("✔ System financial accounts synced (PLATFORM_REVENUE, PAYMENT_CLEARING)");

    // 3. Seed starter course categories
    await db
        .insert(courseCategories)
        .values([...STARTER_CATEGORIES])
        .onConflictDoNothing({ target: courseCategories.slug });
    console.log(`✔ Starter course categories synced (${STARTER_CATEGORIES.length})`);

    // 4. Seed initial Platform Admin account
    await seedAdmin(db, { email: adminEmail, name: adminName, password: adminPassword });
    console.log("✔ Initial Platform Admin ensured");

    console.log("Seeding complete.");
}

if (import.meta.main) {
    seed()
        .then(() => process.exit(0))
        .catch((error: unknown) => {
            const fields = error instanceof z.ZodError ? error.issues.map(({ path }) => path.join(".")) : [];
            console.error(fields.length ? `Seed configuration is invalid for ${fields.join(", ")}.` : "Database seed failed.");
            process.exit(1);
        });
}
