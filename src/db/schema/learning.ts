import { relations, sql } from "drizzle-orm";
import
    {
        boolean,
        check,
        index,
        integer,
        pgTable,
        primaryKey,
        text,
        timestamp,
        uniqueIndex,
        uuid,
        varchar,
    } from "drizzle-orm/pg-core";
import { courses, lessons } from "./courses";
import { enrolmentStatusEnum } from "./enums";
import { purchases } from "./finance";
import { studentUsers } from "./identity";

export const enrolments = pgTable(
    "enrolments",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        studentUserId: uuid("student_user_id")
            .notNull()
            .references(() => studentUsers.id, { onDelete: "restrict" }),
        courseId: uuid("course_id")
            .notNull()
            .references(() => courses.id, { onDelete: "restrict" }),
        purchaseId: uuid("purchase_id").references(() => purchases.id, {
            onDelete: "restrict",
        }),
        status: enrolmentStatusEnum("status").default("ACTIVE").notNull(),
        enrolledAt: timestamp("enrolled_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        completedAt: timestamp("completed_at", { withTimezone: true }),
        revokedAt: timestamp("revoked_at", { withTimezone: true }),
        // Decision 2A: NULL = lifetime access
        expiresAt: timestamp("expires_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        // BR-07: Enforce at most ONE owned enrolment per student + course.
        // COMPLETED still grants lifetime access, so exclude only REVOKED so a
        // refunded course can be re-purchased.
        uniqueIndex("enrolments_unique_owned_student_course_uq")
            .on(table.studentUserId, table.courseId)
            .where(sql`${table.status} IN ('ACTIVE', 'COMPLETED')`),
        index("enrolments_student_idx").on(table.studentUserId),
        index("enrolments_course_idx").on(table.courseId),
    ]
);

export const lessonProgress = pgTable(
    "lesson_progress",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        studentUserId: uuid("student_user_id")
            .notNull()
            .references(() => studentUsers.id, { onDelete: "cascade" }),
        lessonId: uuid("lesson_id")
            .notNull()
            .references(() => lessons.id, { onDelete: "cascade" }),
        watchedSeconds: integer("watched_seconds").default(0).notNull(),
        isCompleted: boolean("is_completed").default(false).notNull(),
        startedAt: timestamp("started_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        completedAt: timestamp("completed_at", { withTimezone: true }),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("lesson_progress_student_lesson_uq").on(
            table.studentUserId,
            table.lessonId
        ),
        check("lesson_progress_watched_non_neg_chk", sql`${table.watchedSeconds} >= 0`),
    ]
);

export const courseProgress = pgTable(
    "course_progress",
    {
        studentUserId: uuid("student_user_id")
            .notNull()
            .references(() => studentUsers.id, { onDelete: "cascade" }),
        courseId: uuid("course_id")
            .notNull()
            .references(() => courses.id, { onDelete: "cascade" }),
        completedLessonsCount: integer("completed_lessons_count")
            .default(0)
            .notNull(),
        totalLessonsCount: integer("total_lessons_count").default(0).notNull(),
        completionPercentage: integer("completion_percentage").default(0).notNull(),
        lastAccessedAt: timestamp("last_accessed_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        primaryKey({ columns: [table.studentUserId, table.courseId] }),
        check(
            "course_progress_pct_range_chk",
            sql`${table.completionPercentage} >= 0 AND ${table.completionPercentage} <= 100`
        ),
    ]
);

export const courseReviews = pgTable(
    "course_reviews",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        studentUserId: uuid("student_user_id")
            .notNull()
            .references(() => studentUsers.id, { onDelete: "cascade" }),
        courseId: uuid("course_id")
            .notNull()
            .references(() => courses.id, { onDelete: "cascade" }),
        rating: integer("rating").notNull(),
        comment: text("comment"),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("course_reviews_student_course_uq").on(
            table.studentUserId,
            table.courseId
        ),
        check(
            "course_reviews_rating_range_chk",
            sql`${table.rating} >= 1 AND ${table.rating} <= 5`
        ),
    ]
);

export const wishlists = pgTable(
    "wishlists",
    {
        studentUserId: uuid("student_user_id")
            .notNull()
            .references(() => studentUsers.id, { onDelete: "cascade" }),
        courseId: uuid("course_id")
            .notNull()
            .references(() => courses.id, { onDelete: "cascade" }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [primaryKey({ columns: [table.studentUserId, table.courseId] })]
);

export const lessonNotes = pgTable(
    "lesson_notes",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        studentUserId: uuid("student_user_id")
            .notNull()
            .references(() => studentUsers.id, { onDelete: "cascade" }),
        lessonId: uuid("lesson_id")
            .notNull()
            .references(() => lessons.id, { onDelete: "cascade" }),
        videoTimestampSeconds: integer("video_timestamp_seconds"),
        content: text("content").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        index("lesson_notes_student_lesson_idx").on(
            table.studentUserId,
            table.lessonId
        ),
    ]
);

export const certificates = pgTable(
    "certificates",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        studentUserId: uuid("student_user_id")
            .notNull()
            .references(() => studentUsers.id, { onDelete: "restrict" }),
        courseId: uuid("course_id")
            .notNull()
            .references(() => courses.id, { onDelete: "restrict" }),
        enrolmentId: uuid("enrolment_id")
            .notNull()
            .references(() => enrolments.id, { onDelete: "restrict" }),
        certificateCode: varchar("certificate_code", { length: 64 }).notNull(),
        pdfUrl: text("pdf_url"),
        issuedAt: timestamp("issued_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        uniqueIndex("certificates_code_uq").on(table.certificateCode),
        uniqueIndex("certificates_enrolment_uq").on(table.enrolmentId),
    ]
);

export const enrolmentsRelations = relations(enrolments, ({ one }) => ({
    student: one(studentUsers, {
        fields: [enrolments.studentUserId],
        references: [studentUsers.id],
    }),
    course: one(courses, {
        fields: [enrolments.courseId],
        references: [courses.id],
    }),
    purchase: one(purchases, {
        fields: [enrolments.purchaseId],
        references: [purchases.id],
    }),
}));
