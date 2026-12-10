import
{
    type AnyPgColumn,
    bigint,
    boolean,
    index,
    integer,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
    uuid,
    varchar,
} from "drizzle-orm/pg-core";
import { userStatusEnum } from "./enums";

function timestamps()
{
    return {
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    };
}

function userColumns()
{
    return {
        id: uuid("id").defaultRandom().primaryKey(),
        email: varchar("email", { length: 255 }).notNull(),
        fullName: varchar("full_name", { length: 150 }).notNull(),
        avatarUrl: text("avatar_url"),
        emailVerified: boolean("email_verified").default(false).notNull(),
        status: userStatusEnum("status").default("ACTIVE").notNull(),
        ...timestamps(),
    };
}

export const studentUsers = pgTable(
    "student_users",
    userColumns(),
    (table) => [uniqueIndex("student_users_email_uq").on(table.email)],
);

// Organisation roles are determined through organisation_members.
export const creatorUsers = pgTable(
    "creator_users",
    { ...userColumns(), phone: varchar("phone", { length: 30 }) },
    (table) => [uniqueIndex("creator_users_email_uq").on(table.email)],
);

export const adminUsers = pgTable(
    "admin_users",
    {
        ...userColumns(),
        mfaEnabled: boolean("mfa_enabled").default(false).notNull(),
        mfaSecret: text("mfa_secret"),
    },
    (table) => [uniqueIndex("admin_users_email_uq").on(table.email)],
);

function authTables(portal: "student" | "creator" | "admin", userId: () => AnyPgColumn)
{
    const session = pgTable(
        `${portal}_sessions`,
        {
            id: uuid("id").defaultRandom().primaryKey(),
            userId: uuid("user_id").notNull().references(userId, { onDelete: "cascade" }),
            token: text("token").notNull(),
            expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
            ipAddress: text("ip_address"),
            userAgent: text("user_agent"),
            ...timestamps(),
        },
        (table) => [
            uniqueIndex(`${portal}_sessions_token_uq`).on(table.token),
            index(`${portal}_sessions_user_idx`).on(table.userId),
        ],
    );

    const account = pgTable(
        `${portal}_auth_accounts`,
        {
            id: uuid("id").defaultRandom().primaryKey(),
            userId: uuid("user_id").notNull().references(userId, { onDelete: "cascade" }),
            accountId: text("account_id").notNull(),
            providerId: text("provider_id").notNull(),
            password: text("password"),
            accessToken: text("access_token"),
            refreshToken: text("refresh_token"),
            idToken: text("id_token"),
            accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
            refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
            scope: text("scope"),
            ...timestamps(),
        },
        (table) => [
            uniqueIndex(`${portal}_auth_accounts_provider_uq`).on(table.providerId, table.accountId),
            index(`${portal}_auth_accounts_user_idx`).on(table.userId),
        ],
    );

    const verification = pgTable(
        `${portal}_verifications`,
        {
            id: uuid("id").defaultRandom().primaryKey(),
            identifier: text("identifier").notNull(),
            value: text("value").notNull(),
            expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
            ...timestamps(),
        },
        (table) => [index(`${portal}_verifications_identifier_idx`).on(table.identifier)],
    );

    const rateLimit = pgTable(
        `${portal}_auth_rate_limits`,
        {
            id: uuid("id").defaultRandom().primaryKey(),
            key: text("key").notNull(),
            count: integer("count").notNull(),
            lastRequest: bigint("last_request", { mode: "number" }).notNull(),
        },
        (table) => [
            uniqueIndex(`${portal}_auth_rate_limits_key_uq`).on(table.key),
            index(`${portal}_auth_rate_limits_last_request_idx`).on(table.lastRequest),
        ],
    );

    return { session, account, verification, rateLimit };
}

export const {
    session: studentSessions,
    account: studentAuthAccounts,
    verification: studentVerifications,
    rateLimit: studentAuthRateLimits,
} = authTables("student", () => studentUsers.id);

export const {
    session: creatorSessions,
    account: creatorAuthAccounts,
    verification: creatorVerifications,
    rateLimit: creatorAuthRateLimits,
} = authTables("creator", () => creatorUsers.id);

export const {
    session: adminSessions,
    account: adminAuthAccounts,
    verification: adminVerifications,
    rateLimit: adminAuthRateLimits,
} = authTables("admin", () => adminUsers.id);
