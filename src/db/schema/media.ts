import { relations, sql } from "drizzle-orm";
import
{
    bigint,
    boolean,
    check,
    index,
    integer,
    pgTable,
    text,
    timestamp,
    uniqueIndex,
    uuid,
    varchar,
} from "drizzle-orm/pg-core";
import { courses, lessons } from "./courses";
import { mediaAssetStatusEnum, mediaAssetTypeEnum } from "./enums";
import { creatorUsers } from "./identity";
import { organisations } from "./organisations";

export const mediaAssets = pgTable(
    "media_assets",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        organisationId: uuid("organisation_id")
            .notNull()
            .references(() => organisations.id, { onDelete: "restrict" }),
        uploadedByUserId: uuid("uploaded_by_user_id")
            .notNull()
            .references(() => creatorUsers.id, { onDelete: "restrict" }),
        courseId: uuid("course_id").references(() => courses.id, {
            onDelete: "set null",
        }),
        lessonId: uuid("lesson_id").references(() => lessons.id, {
            onDelete: "set null",
        }),
        assetType: mediaAssetTypeEnum("asset_type").notNull(),
        status: mediaAssetStatusEnum("status").default("UPLOADING").notNull(),
        // e.g. "s3", "r2", "mux", "cloudflare_stream"
        storageProvider: varchar("storage_provider", { length: 50 }).notNull(),
        // Object key in bucket or remote path (never expose paid keys directly; mint signed URLs)
        storageKey: text("storage_key").notNull(),
        providerAssetId: varchar("provider_asset_id", { length: 255 }),
        playbackId: varchar("playback_id", { length: 255 }),
        fileName: varchar("file_name", { length: 255 }).notNull(),
        mimeType: varchar("mime_type", { length: 120 }).notNull(),
        fileSizeBytes: bigint("file_size_bytes", { mode: "number" }).notNull(),
        durationSeconds: integer("duration_seconds"),
        isPublic: boolean("is_public").default(false).notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        uniqueIndex("media_assets_provider_key_uq").on(
            table.storageProvider,
            table.storageKey
        ),
        index("media_assets_org_idx").on(table.organisationId),
        index("media_assets_course_idx").on(table.courseId),
        index("media_assets_lesson_idx").on(table.lessonId),
        check("media_assets_size_non_neg_chk", sql`${table.fileSizeBytes} >= 0`),
    ]
);

export const mediaAssetsRelations = relations(mediaAssets, ({ one }) => ({
    organisation: one(organisations, {
        fields: [mediaAssets.organisationId],
        references: [organisations.id],
    }),
    uploadedBy: one(creatorUsers, {
        fields: [mediaAssets.uploadedByUserId],
        references: [creatorUsers.id],
    }),
    course: one(courses, {
        fields: [mediaAssets.courseId],
        references: [courses.id],
    }),
    lesson: one(lessons, {
        fields: [mediaAssets.lessonId],
        references: [lessons.id],
    }),
}));
