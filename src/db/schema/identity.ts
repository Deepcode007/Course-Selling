import { relations } from "drizzle-orm";
import
{
    type AnyPgColumn,
    type AnyPgTable,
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

function userColumns(emailVerified = false)
{
    return {
        id: uuid("id").defaultRandom().primaryKey(),
        email: varchar("email", { length: 255 }).notNull(),
        fullName: varchar("full_name", { length: 150 }).notNull(),
        avatarUrl: text("avatar_url"),
        emailVerified: boolean("email_verified").default(emailVerified).notNull(),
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
        ...userColumns(true),
        twoFactorEnabled: boolean("two_factor_enabled").default(false).notNull(),
    },
    (table) => [uniqueIndex("admin_users_email_uq").on(table.email)],
);

function createPortalAuthTables<Prefix extends "student" | "creator" | "admin", UserTableName extends string>(
    prefix: Prefix,
    userTable: AnyPgTable<{ name: UserTableName }> & { id: AnyPgColumn<{ tableName: UserTableName }> },
)
{
    const session = pgTable(
        `${prefix}_sessions`,
        {
            id: uuid("id").defaultRandom().primaryKey(),
            userId: uuid("user_id").notNull().references(() => userTable.id, { onDelete: "cascade" }),
            token: text("token").notNull(),
            expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
            ipAddress: text("ip_address"),
            userAgent: text("user_agent"),
            ...timestamps(),
        },
        (table) => [
            uniqueIndex(`${prefix}_sessions_token_uq`).on(table.token),
            index(`${prefix}_sessions_user_idx`).on(table.userId),
        ],
    );

    const account = pgTable(
        `${prefix}_accounts`,
        {
            id: uuid("id").defaultRandom().primaryKey(),
            userId: uuid("user_id").notNull().references(() => userTable.id, { onDelete: "cascade" }),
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
            uniqueIndex(`${prefix}_accounts_provider_uq`).on(table.providerId, table.accountId),
            index(`${prefix}_accounts_user_idx`).on(table.userId),
        ],
    );

    const verification = pgTable(
        `${prefix}_verifications`,
        {
            id: uuid("id").defaultRandom().primaryKey(),
            identifier: text("identifier").notNull(),
            value: text("value").notNull(),
            expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
            ...timestamps(),
        },
        (table) => [index(`${prefix}_verifications_identifier_idx`).on(table.identifier)],
    );

    const rateLimit = pgTable(
        `${prefix}_auth_rate_limits`,
        {
            id: uuid("id").defaultRandom().primaryKey(),
            key: text("key").notNull(),
            count: integer("count").notNull(),
            lastRequest: bigint("last_request", { mode: "number" }).notNull(),
        },
        (table) => [
            uniqueIndex(`${prefix}_auth_rate_limits_key_uq`).on(table.key),
            index(`${prefix}_auth_rate_limits_last_request_idx`).on(table.lastRequest),
        ],
    );

    const userRelations = relations(userTable, ({ many }) => ({
        sessions: many(session),
        accounts: many(account),
    }));
    const sessionRelations = relations(session, ({ one }) => ({
        user: one(userTable, { fields: [session.userId], references: [userTable.id] }),
    }));
    const accountRelations = relations(account, ({ one }) => ({
        user: one(userTable, { fields: [account.userId], references: [userTable.id] }),
    }));

    return { session, account, verification, rateLimit, userRelations, sessionRelations, accountRelations };
}

export const {
    session: studentSessions,
    account: studentAccounts,
    verification: studentVerifications,
    rateLimit: studentAuthRateLimits,
    userRelations: studentUsersRelations,
    sessionRelations: studentSessionsRelations,
    accountRelations: studentAccountsRelations,
} = createPortalAuthTables("student", studentUsers);

export const {
    session: creatorSessions,
    account: creatorAccounts,
    verification: creatorVerifications,
    rateLimit: creatorAuthRateLimits,
    userRelations: creatorUsersRelations,
    sessionRelations: creatorSessionsRelations,
    accountRelations: creatorAccountsRelations,
} = createPortalAuthTables("creator", creatorUsers);

export const {
    session: adminSessions,
    account: adminAccounts,
    verification: adminVerifications,
    rateLimit: adminAuthRateLimits,
    userRelations: adminUsersRelations,
    sessionRelations: adminSessionsRelations,
    accountRelations: adminAccountsRelations,
} = createPortalAuthTables("admin", adminUsers);

export const adminTwoFactors = pgTable(
    "admin_two_factors",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        userId: uuid("user_id").notNull().references(() => adminUsers.id, { onDelete: "cascade" }),
        secret: text("secret").notNull(),
        backupCodes: text("backup_codes").notNull(),
        verified: boolean("verified").default(true).notNull(),
        failedVerificationCount: integer("failed_verification_count").default(0).notNull(),
        lockedUntil: timestamp("locked_until", { withTimezone: true }),
    },
    (table) => [
        index("admin_two_factors_user_idx").on(table.userId),
        index("admin_two_factors_secret_idx").on(table.secret),
    ],
);

export const adminTwoFactorsRelations = relations(adminTwoFactors, ({ one }) => ({
    user: one(adminUsers, { fields: [adminTwoFactors.userId], references: [adminUsers.id] }),
}));
