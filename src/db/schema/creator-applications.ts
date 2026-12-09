import { relations } from "drizzle-orm";
import
{
    index,
    integer,
    pgTable,
    text,
    timestamp,
    uuid,
    varchar,
} from "drizzle-orm/pg-core";
import
{
    applicationReviewDecisionEnum,
    creatorApplicationStatusEnum,
} from "./enums";
import { adminUsers, creatorUsers } from "./identity";

export const creatorApplications = pgTable(
    "creator_applications",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        creatorUserId: uuid("creator_user_id")
            .notNull()
            .references(() => creatorUsers.id, { onDelete: "restrict" }),
        proposedOrgName: varchar("proposed_org_name", { length: 150 }).notNull(),
        proposedOrgSlug: varchar("proposed_org_slug", { length: 150 }).notNull(),
        bio: text("bio").notNull(),
        portfolioUrl: text("portfolio_url"),
        experienceSummary: text("experience_summary"),
        status: creatorApplicationStatusEnum("status").default("DRAFT").notNull(),
        submittedAt: timestamp("submitted_at", { withTimezone: true }),
        decidedAt: timestamp("decided_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        index("creator_apps_user_idx").on(table.creatorUserId),
        index("creator_apps_status_idx").on(table.status),
    ]
);

export const creatorApplicationReviews = pgTable(
    "creator_application_reviews",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        applicationId: uuid("application_id")
            .notNull()
            .references(() => creatorApplications.id, { onDelete: "cascade" }),
        adminUserId: uuid("admin_user_id")
            .notNull()
            .references(() => adminUsers.id, { onDelete: "restrict" }),
        decision: applicationReviewDecisionEnum("decision").notNull(),
        approvedCommissionBps: integer("approved_commission_bps"),
        notes: text("notes"),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        index("creator_app_reviews_app_idx").on(table.applicationId),
        index("creator_app_reviews_admin_idx").on(table.adminUserId),
    ]
);

export const creatorApplicationsRelations = relations(
    creatorApplications,
    ({ one, many }) => ({
        applicant: one(creatorUsers, {
            fields: [creatorApplications.creatorUserId],
            references: [creatorUsers.id],
        }),
        reviews: many(creatorApplicationReviews),
    })
);

export const creatorApplicationReviewsRelations = relations(
    creatorApplicationReviews,
    ({ one }) => ({
        application: one(creatorApplications, {
            fields: [creatorApplicationReviews.applicationId],
            references: [creatorApplications.id],
        }),
        reviewer: one(adminUsers, {
            fields: [creatorApplicationReviews.adminUserId],
            references: [adminUsers.id],
        }),
    })
);
