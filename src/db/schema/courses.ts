import { relations, sql } from "drizzle-orm";
import
    {
        bigint,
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
import
    {
        courseDifficultyEnum,
        courseStatusEnum,
        courseVisibilityEnum,
        instructorTypeEnum,
        lessonContentTypeEnum,
        lessonStatusEnum,
    } from "./enums";
import { creatorUsers } from "./identity";
import { organisations } from "./organisations";

export const courseCategories = pgTable(
    "course_categories",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        name: varchar("name", { length: 100 }).notNull(),
        slug: varchar("slug", { length: 100 }).notNull(),
        description: text("description"),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [uniqueIndex("course_categories_slug_uq").on(table.slug)]
);

export const tags = pgTable(
    "tags",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        name: varchar("name", { length: 60 }).notNull(),
        slug: varchar("slug", { length: 60 }).notNull(),
    },
    (table) => [uniqueIndex("tags_slug_uq").on(table.slug)]
);

export const courses = pgTable(
    "courses",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        organisationId: uuid("organisation_id")
            .notNull()
            .references(() => organisations.id, { onDelete: "restrict" }),
        categoryId: uuid("category_id").references(() => courseCategories.id, {
            onDelete: "set null",
        }),
        title: varchar("title", { length: 200 }).notNull(),
        subtitle: varchar("subtitle", { length: 300 }),
        slug: varchar("slug", { length: 200 }).notNull(),
        description: text("description"),
        thumbnailUrl: text("thumbnail_url"),
        promoVideoUrl: text("promo_video_url"),
        difficulty: courseDifficultyEnum("difficulty")
            .default("ALL_LEVELS")
            .notNull(),
        language: varchar("language", { length: 50 }).default("English").notNull(),
        prerequisites: text("prerequisites"),
        learningObjectives: text("learning_objectives"),
        // Current active price in integer minor units (e.g. ₹2,000 = 200000 paise)
        priceAmount: bigint("price_amount", { mode: "number" })
            .default(0)
            .notNull(),
        currency: varchar("currency", { length: 3 }).default("INR").notNull(),
        status: courseStatusEnum("status").default("DRAFT").notNull(),
        visibility: courseVisibilityEnum("visibility").default("PUBLIC").notNull(),
        // Separate from publication status so published courses can pause new sales
        isPurchasable: boolean("is_purchasable").default(false).notNull(),
        publishedAt: timestamp("published_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("courses_org_slug_uq").on(table.organisationId, table.slug),
        index("courses_org_idx").on(table.organisationId),
        index("courses_category_idx").on(table.categoryId),
        index("courses_status_vis_idx").on(table.status, table.visibility),
        check("courses_price_non_negative_chk", sql`${table.priceAmount} >= 0`),
    ]
);

// Audit trail of creator price changes (Decision 5A: instant price edits for new purchases)
export const coursePricing = pgTable(
    "course_pricing",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        courseId: uuid("course_id")
            .notNull()
            .references(() => courses.id, { onDelete: "cascade" }),
        amount: bigint("amount", { mode: "number" }).notNull(),
        currency: varchar("currency", { length: 3 }).default("INR").notNull(),
        changedByUserId: uuid("changed_by_user_id")
            .notNull()
            .references(() => creatorUsers.id, { onDelete: "restrict" }),
        effectiveFrom: timestamp("effective_from", { withTimezone: true })
            .defaultNow()
            .notNull(),
        effectiveUntil: timestamp("effective_until", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        index("course_pricing_course_idx").on(table.courseId),
        check("course_pricing_amount_non_negative_chk", sql`${table.amount} >= 0`),
    ]
);

// M:N instructor assignment (Decision 4A: any assigned employee/owner can teach)
export const courseInstructors = pgTable(
    "course_instructors",
    {
        courseId: uuid("course_id")
            .notNull()
            .references(() => courses.id, { onDelete: "cascade" }),
        creatorUserId: uuid("creator_user_id")
            .notNull()
            .references(() => creatorUsers.id, { onDelete: "restrict" }),
        instructorType: instructorTypeEnum("instructor_type")
            .default("CO_INSTRUCTOR")
            .notNull(),
        displayOrder: integer("display_order").default(0).notNull(),
        assignedAt: timestamp("assigned_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        primaryKey({ columns: [table.courseId, table.creatorUserId] }),
        index("course_instructors_user_idx").on(table.creatorUserId),
    ]
);

export const courseTags = pgTable(
    "course_tags",
    {
        courseId: uuid("course_id")
            .notNull()
            .references(() => courses.id, { onDelete: "cascade" }),
        tagId: uuid("tag_id")
            .notNull()
            .references(() => tags.id, { onDelete: "cascade" }),
    },
    (table) => [primaryKey({ columns: [table.courseId, table.tagId] })]
);

export const sections = pgTable(
    "sections",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        courseId: uuid("course_id")
            .notNull()
            .references(() => courses.id, { onDelete: "cascade" }),
        title: varchar("title", { length: 200 }).notNull(),
        description: text("description"),
        position: integer("position").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [index("sections_course_pos_idx").on(table.courseId, table.position)]
);

export const lessons = pgTable(
    "lessons",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        sectionId: uuid("section_id")
            .notNull()
            .references(() => sections.id, { onDelete: "cascade" }),
        title: varchar("title", { length: 200 }).notNull(),
        description: text("description"),
        contentType: lessonContentTypeEnum("content_type").notNull(),
        // S3 key or external video provider ID (never expose raw paid URLs publicly)
        contentUrl: text("content_url"),
        textContent: text("text_content"),
        durationSeconds: integer("duration_seconds").default(0).notNull(),
        position: integer("position").notNull(),
        isPreview: boolean("is_preview").default(false).notNull(),
        status: lessonStatusEnum("status").default("DRAFT").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [index("lessons_section_pos_idx").on(table.sectionId, table.position)]
);

export const lessonResources = pgTable(
    "lesson_resources",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        lessonId: uuid("lesson_id")
            .notNull()
            .references(() => lessons.id, { onDelete: "cascade" }),
        title: varchar("title", { length: 200 }).notNull(),
        fileUrl: text("file_url").notNull(),
        mimeType: varchar("mime_type", { length: 120 }),
        fileSizeBytes: bigint("file_size_bytes", { mode: "number" }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [index("lesson_resources_lesson_idx").on(table.lessonId)]
);

export const coursesRelations = relations(courses, ({ one, many }) => ({
    organisation: one(organisations, {
        fields: [courses.organisationId],
        references: [organisations.id],
    }),
    category: one(courseCategories, {
        fields: [courses.categoryId],
        references: [courseCategories.id],
    }),
    instructors: many(courseInstructors),
    sections: many(sections),
    pricingHistory: many(coursePricing),
    tags: many(courseTags),
}));

export const sectionsRelations = relations(sections, ({ one, many }) => ({
    course: one(courses, {
        fields: [sections.courseId],
        references: [courses.id],
    }),
    lessons: many(lessons),
}));

export const lessonsRelations = relations(lessons, ({ one, many }) => ({
    section: one(sections, {
        fields: [lessons.sectionId],
        references: [sections.id],
    }),
    resources: many(lessonResources),
}));
