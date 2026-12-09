import { relations, sql } from "drizzle-orm";
import { boolean, check, index, jsonb, pgTable, text, timestamp, uuid, varchar, } from "drizzle-orm/pg-core";
import { courses } from "./courses";
import
{
    accountPortalEnum,
    notificationChannelEnum,
    supportTicketPriorityEnum,
    supportTicketStatusEnum,
} from "./enums";
import { adminUsers, creatorUsers, studentUsers } from "./identity";
import { organisations } from "./organisations";

export const notifications = pgTable(
    "notifications",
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
        channel: notificationChannelEnum("channel").default("IN_APP").notNull(),
        type: varchar("type", { length: 80 }).notNull(), // e.g. "COURSE_PURCHASED", "PAYOUT_APPROVED"
        title: varchar("title", { length: 200 }).notNull(),
        body: text("body").notNull(),
        actionUrl: text("action_url"),
        metadata: jsonb("metadata").$type<Record<string, unknown>>(),
        readAt: timestamp("read_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        check(
            "notifications_single_recipient_chk",
            sql`(
        (portal = 'STUDENT' AND student_user_id IS NOT NULL AND creator_user_id IS NULL AND admin_user_id IS NULL) OR
        (portal = 'CREATOR' AND creator_user_id IS NOT NULL AND student_user_id IS NULL AND admin_user_id IS NULL) OR
        (portal = 'ADMIN'   AND admin_user_id   IS NOT NULL AND student_user_id IS NULL AND creator_user_id IS NULL)
      )`
        ),
        index("notifications_student_unread_idx").on(
            table.studentUserId,
            table.readAt,
            table.createdAt
        ),
        index("notifications_creator_unread_idx").on(
            table.creatorUserId,
            table.readAt,
            table.createdAt
        ),
        index("notifications_admin_unread_idx").on(
            table.adminUserId,
            table.readAt,
            table.createdAt
        ),
    ]
);

export const courseAnnouncements = pgTable(
    "course_announcements",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        courseId: uuid("course_id")
            .notNull()
            .references(() => courses.id, { onDelete: "cascade" }),
        organisationId: uuid("organisation_id")
            .notNull()
            .references(() => organisations.id, { onDelete: "cascade" }),
        authorUserId: uuid("author_user_id")
            .notNull()
            .references(() => creatorUsers.id, { onDelete: "restrict" }),
        title: varchar("title", { length: 200 }).notNull(),
        content: text("content").notNull(),
        publishedAt: timestamp("published_at", { withTimezone: true })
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
        index("course_announcements_course_pub_idx").on(
            table.courseId,
            table.publishedAt
        ),
    ]
);

export const supportTickets = pgTable(
    "support_tickets",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        portal: accountPortalEnum("portal").notNull(),
        studentUserId: uuid("student_user_id").references(() => studentUsers.id, {
            onDelete: "restrict",
        }),
        creatorUserId: uuid("creator_user_id").references(() => creatorUsers.id, {
            onDelete: "restrict",
        }),
        organisationId: uuid("organisation_id").references(() => organisations.id, {
            onDelete: "set null",
        }),
        courseId: uuid("course_id").references(() => courses.id, {
            onDelete: "set null",
        }),
        subject: varchar("subject", { length: 200 }).notNull(),
        description: text("description").notNull(),
        status: supportTicketStatusEnum("status").default("OPEN").notNull(),
        priority: supportTicketPriorityEnum("priority").default("MEDIUM").notNull(),
        assignedAdminId: uuid("assigned_admin_id").references(() => adminUsers.id, {
            onDelete: "set null",
        }),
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
        check(
            "support_tickets_opener_chk",
            sql`(
        (portal = 'STUDENT' AND student_user_id IS NOT NULL AND creator_user_id IS NULL) OR
        (portal = 'CREATOR' AND creator_user_id IS NOT NULL AND student_user_id IS NULL)
      )`
        ),
        index("support_tickets_status_prio_idx").on(table.status, table.priority),
        index("support_tickets_student_idx").on(table.studentUserId),
        index("support_tickets_creator_idx").on(table.creatorUserId),
    ]
);

export const supportTicketMessages = pgTable(
    "support_ticket_messages",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        ticketId: uuid("ticket_id")
            .notNull()
            .references(() => supportTickets.id, { onDelete: "cascade" }),
        senderPortal: accountPortalEnum("sender_portal").notNull(),
        studentUserId: uuid("student_user_id").references(() => studentUsers.id, {
            onDelete: "set null",
        }),
        creatorUserId: uuid("creator_user_id").references(() => creatorUsers.id, {
            onDelete: "set null",
        }),
        adminUserId: uuid("admin_user_id").references(() => adminUsers.id, {
            onDelete: "set null",
        }),
        body: text("body").notNull(),
        // Allows Platform Admins to leave internal triage notes hidden from the opener
        isInternalNote: boolean("is_internal_note").default(false).notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        check(
            "support_ticket_msgs_sender_chk",
            sql`(
        (sender_portal = 'STUDENT' AND student_user_id IS NOT NULL AND creator_user_id IS NULL AND admin_user_id IS NULL) OR
        (sender_portal = 'CREATOR' AND creator_user_id IS NOT NULL AND student_user_id IS NULL AND admin_user_id IS NULL) OR
        (sender_portal = 'ADMIN'   AND admin_user_id   IS NOT NULL AND student_user_id IS NULL AND creator_user_id IS NULL)
      )`
        ),
        index("support_ticket_msgs_ticket_created_idx").on(
            table.ticketId,
            table.createdAt
        ),
    ]
);

export const courseAnnouncementsRelations = relations(
    courseAnnouncements,
    ({ one }) => ({
        course: one(courses, {
            fields: [courseAnnouncements.courseId],
            references: [courses.id],
        }),
        organisation: one(organisations, {
            fields: [courseAnnouncements.organisationId],
            references: [organisations.id],
        }),
        author: one(creatorUsers, {
            fields: [courseAnnouncements.authorUserId],
            references: [creatorUsers.id],
        }),
    })
);

export const supportTicketsRelations = relations(
    supportTickets,
    ({ one, many }) => ({
        student: one(studentUsers, {
            fields: [supportTickets.studentUserId],
            references: [studentUsers.id],
        }),
        creator: one(creatorUsers, {
            fields: [supportTickets.creatorUserId],
            references: [creatorUsers.id],
        }),
        assignedAdmin: one(adminUsers, {
            fields: [supportTickets.assignedAdminId],
            references: [adminUsers.id],
        }),
        messages: many(supportTicketMessages),
    })
);

export const supportTicketMessagesRelations = relations(
    supportTicketMessages,
    ({ one }) => ({
        ticket: one(supportTickets, {
            fields: [supportTicketMessages.ticketId],
            references: [supportTickets.id],
        }),
    })
);
