import { sql } from "drizzle-orm";
import
    {
        boolean,
        check,
        index,
        pgTable,
        text,
        timestamp,
        uniqueIndex,
        uuid,
        varchar,
    } from "drizzle-orm/pg-core";
import { accountPortalEnum, userStatusEnum } from "./enums";

// Reusable CHECK helper: ensures exactly one user FK matches the portal
const exactlyOneOwnerCheck = (name: string) =>
    check(
        name,
        sql`(
      (portal = 'STUDENT' AND student_user_id IS NOT NULL AND creator_user_id IS NULL AND admin_user_id IS NULL) OR
      (portal = 'CREATOR' AND creator_user_id IS NOT NULL AND student_user_id IS NULL AND admin_user_id IS NULL) OR
      (portal = 'ADMIN'   AND admin_user_id   IS NOT NULL AND student_user_id IS NULL AND creator_user_id IS NULL)
    )`
    );

export const studentUsers = pgTable(
    "student_users",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        email: varchar("email", { length: 255 }).notNull(),
        passwordHash: varchar("password_hash", { length: 255 }),
        fullName: varchar("full_name", { length: 150 }).notNull(),
        avatarUrl: text("avatar_url"),
        emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
        status: userStatusEnum("status").default("PENDING_VERIFICATION").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [uniqueIndex("student_users_email_uq").on(table.email)]
);

// Represents both Organisation Owners and Employees (role is determined via organisation_members)
export const creatorUsers = pgTable(
    "creator_users",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        email: varchar("email", { length: 255 }).notNull(),
        passwordHash: varchar("password_hash", { length: 255 }),
        fullName: varchar("full_name", { length: 150 }).notNull(),
        phone: varchar("phone", { length: 30 }),
        avatarUrl: text("avatar_url"),
        emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
        status: userStatusEnum("status").default("PENDING_VERIFICATION").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [uniqueIndex("creator_users_email_uq").on(table.email)]
);

export const adminUsers = pgTable(
    "admin_users",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        email: varchar("email", { length: 255 }).notNull(),
        passwordHash: varchar("password_hash", { length: 255 }).notNull(),
        fullName: varchar("full_name", { length: 150 }).notNull(),
        mfaEnabled: boolean("mfa_enabled").default(false).notNull(),
        mfaSecret: text("mfa_secret"),
        status: userStatusEnum("status").default("ACTIVE").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [uniqueIndex("admin_users_email_uq").on(table.email)]
);

export const authAccounts = pgTable(
    "auth_accounts",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        portal: accountPortalEnum("portal").notNull(),
        studentUserId: uuid("student_user_id").references(() => studentUsers.id, {
            onDelete: "cascade",
        }),
        creatorUserId: uuid("creator_user_id").references(() => creatorUsers.id, {
            onDelete: "cascade",
        }),
        adminUserId: uuid("admin_user_id").references(() => adminUsers.id, {
            onDelete: "cascade",
        }),
        provider: varchar("provider", { length: 50 }).notNull(), // e.g., "google"
        providerAccountId: varchar("provider_account_id", { length: 255 }).notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        exactlyOneOwnerCheck("auth_accounts_single_owner_chk"),
        uniqueIndex("auth_accounts_portal_provider_uq").on(
            table.portal,
            table.provider,
            table.providerAccountId
        ),
    ]
);

export const sessions = pgTable(
    "sessions",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        portal: accountPortalEnum("portal").notNull(),
        studentUserId: uuid("student_user_id").references(() => studentUsers.id, {
            onDelete: "cascade",
        }),
        creatorUserId: uuid("creator_user_id").references(() => creatorUsers.id, {
            onDelete: "cascade",
        }),
        adminUserId: uuid("admin_user_id").references(() => adminUsers.id, {
            onDelete: "cascade",
        }),
        tokenHash: varchar("token_hash", { length: 255 }).notNull(),
        ipAddress: varchar("ip_address", { length: 45 }),
        userAgent: text("user_agent"),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        revokedAt: timestamp("revoked_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        exactlyOneOwnerCheck("sessions_single_owner_chk"),
        uniqueIndex("sessions_token_hash_uq").on(table.tokenHash),
        index("sessions_student_idx").on(table.studentUserId),
        index("sessions_creator_idx").on(table.creatorUserId),
        index("sessions_admin_idx").on(table.adminUserId),
    ]
);

export const emailVerifications = pgTable(
    "email_verifications",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        portal: accountPortalEnum("portal").notNull(),
        studentUserId: uuid("student_user_id").references(() => studentUsers.id, {
            onDelete: "cascade",
        }),
        creatorUserId: uuid("creator_user_id").references(() => creatorUsers.id, {
            onDelete: "cascade",
        }),
        adminUserId: uuid("admin_user_id").references(() => adminUsers.id, {
            onDelete: "cascade",
        }),
        tokenHash: varchar("token_hash", { length: 255 }).notNull(),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        usedAt: timestamp("used_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        exactlyOneOwnerCheck("email_verifications_single_owner_chk"),
        uniqueIndex("email_verifications_token_hash_uq").on(table.tokenHash),
    ]
);

export const passwordResetTokens = pgTable(
    "password_reset_tokens",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        portal: accountPortalEnum("portal").notNull(),
        studentUserId: uuid("student_user_id").references(() => studentUsers.id, {
            onDelete: "cascade",
        }),
        creatorUserId: uuid("creator_user_id").references(() => creatorUsers.id, {
            onDelete: "cascade",
        }),
        adminUserId: uuid("admin_user_id").references(() => adminUsers.id, {
            onDelete: "cascade",
        }),
        tokenHash: varchar("token_hash", { length: 255 }).notNull(),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        usedAt: timestamp("used_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        exactlyOneOwnerCheck("password_reset_tokens_single_owner_chk"),
        uniqueIndex("password_reset_tokens_token_hash_uq").on(table.tokenHash),
    ]
);
