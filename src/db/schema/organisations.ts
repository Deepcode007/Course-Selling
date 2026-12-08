import { relations, sql } from "drizzle-orm";
import
{
    boolean,
    index,
    pgTable,
    primaryKey,
    text,
    timestamp,
    uniqueIndex,
    uuid,
    varchar,
} from "drizzle-orm/pg-core";
import { creatorApplications } from "./creator-applications";
import
{
    invitationStatusEnum,
    membershipStatusEnum,
    organisationStatusEnum,
} from "./enums";
import { creatorUsers } from "./identity";

export const organisations = pgTable(
    "organisations",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        applicationId: uuid("application_id")
            .notNull()
            .references(() => creatorApplications.id, { onDelete: "restrict" }),
        name: varchar("name", { length: 150 }).notNull(),
        slug: varchar("slug", { length: 150 }).notNull(),
        description: text("description"),
        logoUrl: text("logo_url"),
        ownerUserId: uuid("owner_user_id")
            .notNull()
            .references(() => creatorUsers.id, { onDelete: "restrict" }),
        status: organisationStatusEnum("status").default("ACTIVE").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("organisations_slug_uq").on(table.slug),
        uniqueIndex("organisations_application_uq").on(table.applicationId),
        index("organisations_owner_idx").on(table.ownerUserId),
    ]
);

// Org-scoped roles (default roles like Owner/Admin/Instructor/Editor/Support/Analyst seeded per org)
export const roles = pgTable(
    "roles",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        organisationId: uuid("organisation_id")
            .notNull()
            .references(() => organisations.id, { onDelete: "cascade" }),
        name: varchar("name", { length: 80 }).notNull(),
        slug: varchar("slug", { length: 80 }).notNull(),
        isSystem: boolean("is_system").default(false).notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("roles_org_slug_uq").on(table.organisationId, table.slug),
    ]
);

// Global catalog of atomic permission keys (e.g. "course:create", "team:invite", "finance:view")
export const permissions = pgTable(
    "permissions",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        key: varchar("key", { length: 100 }).notNull(),
        module: varchar("module", { length: 60 }).notNull(),
        description: text("description"),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [uniqueIndex("permissions_key_uq").on(table.key)]
);

export const rolePermissions = pgTable(
    "role_permissions",
    {
        roleId: uuid("role_id")
            .notNull()
            .references(() => roles.id, { onDelete: "cascade" }),
        permissionId: uuid("permission_id")
            .notNull()
            .references(() => permissions.id, { onDelete: "cascade" }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [primaryKey({ columns: [table.roleId, table.permissionId] })]
);

export const organisationMembers = pgTable(
    "organisation_members",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        organisationId: uuid("organisation_id")
            .notNull()
            .references(() => organisations.id, { onDelete: "cascade" }),
        creatorUserId: uuid("creator_user_id")
            .notNull()
            .references(() => creatorUsers.id, { onDelete: "cascade" }),
        roleId: uuid("role_id")
            .notNull()
            .references(() => roles.id, { onDelete: "restrict" }),
        status: membershipStatusEnum("status").default("ACTIVE").notNull(),
        joinedAt: timestamp("joined_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("org_members_org_user_uq").on(
            table.organisationId,
            table.creatorUserId
        ),
        index("org_members_user_idx").on(table.creatorUserId),
    ]
);

export const organisationInvitations = pgTable(
    "organisation_invitations",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        organisationId: uuid("organisation_id")
            .notNull()
            .references(() => organisations.id, { onDelete: "cascade" }),
        email: varchar("email", { length: 255 }).notNull(),
        roleId: uuid("role_id")
            .notNull()
            .references(() => roles.id, { onDelete: "restrict" }),
        invitedByUserId: uuid("invited_by_user_id")
            .notNull()
            .references(() => creatorUsers.id, { onDelete: "restrict" }),
        tokenHash: varchar("token_hash", { length: 255 }).notNull(),
        status: invitationStatusEnum("status").default("PENDING").notNull(),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        acceptedAt: timestamp("accepted_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        uniqueIndex("org_invitations_token_hash_uq").on(table.tokenHash),
        // Prevent duplicate pending invites to the same email within the same org
        uniqueIndex("org_invitations_pending_org_email_uq")
            .on(table.organisationId, table.email)
            .where(sql`${table.status} = 'PENDING'`),
    ]
);

export const organisationsRelations = relations(
    organisations,
    ({ one, many }) => ({
        owner: one(creatorUsers, {
            fields: [organisations.ownerUserId],
            references: [creatorUsers.id],
        }),
        application: one(creatorApplications, {
            fields: [organisations.applicationId],
            references: [creatorApplications.id],
        }),
        roles: many(roles),
        members: many(organisationMembers),
        invitations: many(organisationInvitations),
    })
);

export const rolesRelations = relations(roles, ({ one, many }) => ({
    organisation: one(organisations, {
        fields: [roles.organisationId],
        references: [organisations.id],
    }),
    rolePermissions: many(rolePermissions),
    members: many(organisationMembers),
}));

export const permissionsRelations = relations(permissions, ({ many }) => ({
    rolePermissions: many(rolePermissions),
}));

export const rolePermissionsRelations = relations(
    rolePermissions,
    ({ one }) => ({
        role: one(roles, {
            fields: [rolePermissions.roleId],
            references: [roles.id],
        }),
        permission: one(permissions, {
            fields: [rolePermissions.permissionId],
            references: [permissions.id],
        }),
    })
);

export const organisationMembersRelations = relations(
    organisationMembers,
    ({ one }) => ({
        organisation: one(organisations, {
            fields: [organisationMembers.organisationId],
            references: [organisations.id],
        }),
        user: one(creatorUsers, {
            fields: [organisationMembers.creatorUserId],
            references: [creatorUsers.id],
        }),
        role: one(roles, {
            fields: [organisationMembers.roleId],
            references: [roles.id],
        }),
    })
);
