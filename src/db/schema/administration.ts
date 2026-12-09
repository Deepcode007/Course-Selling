import { relations, sql } from "drizzle-orm";
import
{
    check,
    index,
    jsonb,
    pgTable,
    text,
    timestamp,
    uuid,
    varchar,
} from "drizzle-orm/pg-core";
import { courses } from "./courses";
import
{
    accountPortalEnum,
    courseReportReasonEnum,
    courseReportStatusEnum,
} from "./enums";
import { adminUsers, creatorUsers, studentUsers } from "./identity";
import { organisations } from "./organisations";

// IMMUTABLE append-only audit trail for security, compliance, and admin governance
export const auditLogs = pgTable(
    "audit_logs",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        // NULL actorPortal = automated background/system job
        actorPortal: accountPortalEnum("actor_portal"),
        studentUserId: uuid("student_user_id").references(() => studentUsers.id, {
            onDelete: "set null",
        }),
        creatorUserId: uuid("creator_user_id").references(() => creatorUsers.id, {
            onDelete: "set null",
        }),
        adminUserId: uuid("admin_user_id").references(() => adminUsers.id, {
            onDelete: "set null",
        }),
        organisationId: uuid("organisation_id").references(() => organisations.id, {
            onDelete: "set null",
        }),
        action: varchar("action", { length: 120 }).notNull(), // e.g. "refund.completed", "org.suspended"
        entityType: varchar("entity_type", { length: 80 }).notNull(), // e.g. "purchase", "course", "admin_user"
        entityId: uuid("entity_id"),
        metadata: jsonb("metadata").$type<Record<string, unknown>>(),
        ipAddress: varchar("ip_address", { length: 45 }),
        userAgent: text("user_agent"),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        check(
            "audit_logs_actor_consistency_chk",
            sql`(
        (actor_portal IS NULL    AND student_user_id IS NULL AND creator_user_id IS NULL AND admin_user_id IS NULL) OR
        (actor_portal = 'STUDENT' AND student_user_id IS NOT NULL AND creator_user_id IS NULL AND admin_user_id IS NULL) OR
        (actor_portal = 'CREATOR' AND creator_user_id IS NOT NULL AND student_user_id IS NULL AND admin_user_id IS NULL) OR
        (actor_portal = 'ADMIN'   AND admin_user_id   IS NOT NULL AND student_user_id IS NULL AND creator_user_id IS NULL)
      )`
        ),
        index("audit_logs_entity_idx").on(table.entityType, table.entityId),
        index("audit_logs_org_created_idx").on(
            table.organisationId,
            table.createdAt
        ),
        index("audit_logs_action_created_idx").on(table.action, table.createdAt),
    ]
);

export const courseReports = pgTable(
    "course_reports",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        courseId: uuid("course_id")
            .notNull()
            .references(() => courses.id, { onDelete: "cascade" }),
        reporterStudentId: uuid("reporter_student_id")
            .notNull()
            .references(() => studentUsers.id, { onDelete: "restrict" }),
        reason: courseReportReasonEnum("reason").notNull(),
        details: text("details").notNull(),
        status: courseReportStatusEnum("status").default("OPEN").notNull(),
        reviewedByAdminId: uuid("reviewed_by_admin_id").references(
            () => adminUsers.id,
            { onDelete: "set null" }
        ),
        resolutionNotes: text("resolution_notes"),
        resolvedAt: timestamp("resolved_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        index("course_reports_status_created_idx").on(table.status, table.createdAt),
        index("course_reports_course_idx").on(table.courseId),
    ]
);

// Dynamic platform-wide configuration (e.g. min_payout_amount_paise, maintenance_mode)
export const platformSettings = pgTable("platform_settings", {
    key: varchar("key", { length: 100 }).primaryKey(),
    value: jsonb("value").$type<unknown>().notNull(),
    description: text("description"),
    updatedByAdminId: uuid("updated_by_admin_id").references(
        () => adminUsers.id,
        { onDelete: "set null" }
    ),
    updatedAt: timestamp("updated_at", { withTimezone: true })
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});

export const courseReportsRelations = relations(courseReports, ({ one }) => ({
    course: one(courses, {
        fields: [courseReports.courseId],
        references: [courses.id],
    }),
    reporter: one(studentUsers, {
        fields: [courseReports.reporterStudentId],
        references: [studentUsers.id],
    }),
    reviewedBy: one(adminUsers, {
        fields: [courseReports.reviewedByAdminId],
        references: [adminUsers.id],
    }),
}));
