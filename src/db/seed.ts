import { getEnv } from "@/env";
import { db } from "./index";
import { adminUsers, courseCategories, financialAccounts, permissions, } from "./schema";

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
    const adminEmail =
        getEnv().SEED_ADMIN_EMAIL ?? "admin@courseplatform.local";
    const adminPassword =
        getEnv().SEED_ADMIN_PASSWORD ?? "ChangeMeImmediately!123";
    const adminName = getEnv().SEED_ADMIN_NAME ?? "Platform Super Admin";

    if (!getEnv().SEED_ADMIN_PASSWORD)
    {
        console.warn(
            "⚠ Using default dev password for Platform Admin. Set SEED_ADMIN_PASSWORD in .env.local for non-local environments."
        );
    }

    const passwordHash = await Bun.password.hash(adminPassword, {
        algorithm: "argon2id",
        memoryCost: 65536,
        timeCost: 3,
    });

    await db
        .insert(adminUsers)
        .values({
            email: adminEmail.toLowerCase(),
            passwordHash,
            fullName: adminName,
            mfaEnabled: false,
            status: "ACTIVE",
        })
        .onConflictDoNothing({ target: adminUsers.email });
    console.log(`✔ Initial Platform Admin ensured (${adminEmail.toLowerCase()})`);

    console.log("Seeding complete.");
}

seed()
    .then(() => process.exit(0))
    .catch((err) =>
    {
        console.error("Seed failed:", err);
        process.exit(1);
    });
