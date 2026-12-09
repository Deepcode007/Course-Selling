CREATE TYPE "public"."course_report_reason" AS ENUM('SPAM', 'MISLEADING', 'COPYRIGHT', 'INAPPROPRIATE', 'BROKEN_CONTENT', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."course_report_status" AS ENUM('OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED');--> statement-breakpoint
CREATE TYPE "public"."media_asset_status" AS ENUM('UPLOADING', 'PROCESSING', 'READY', 'FAILED', 'DELETED');--> statement-breakpoint
CREATE TYPE "public"."media_asset_type" AS ENUM('VIDEO', 'IMAGE', 'DOCUMENT', 'AUDIO');--> statement-breakpoint
CREATE TYPE "public"."notification_channel" AS ENUM('IN_APP', 'EMAIL');--> statement-breakpoint
CREATE TYPE "public"."support_ticket_priority" AS ENUM('LOW', 'MEDIUM', 'HIGH', 'URGENT');--> statement-breakpoint
CREATE TYPE "public"."support_ticket_status" AS ENUM('OPEN', 'IN_PROGRESS', 'WAITING_ON_USER', 'RESOLVED', 'CLOSED');--> statement-breakpoint
CREATE TABLE "course_announcements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"course_id" uuid NOT NULL,
	"organisation_id" uuid NOT NULL,
	"author_user_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"content" text NOT NULL,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"portal" "account_portal" NOT NULL,
	"student_user_id" uuid,
	"creator_user_id" uuid,
	"admin_user_id" uuid,
	"channel" "notification_channel" DEFAULT 'IN_APP' NOT NULL,
	"type" varchar(80) NOT NULL,
	"title" varchar(200) NOT NULL,
	"body" text NOT NULL,
	"action_url" text,
	"metadata" jsonb,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notifications_single_recipient_chk" CHECK ((
        (portal = 'STUDENT' AND student_user_id IS NOT NULL AND creator_user_id IS NULL AND admin_user_id IS NULL) OR
        (portal = 'CREATOR' AND creator_user_id IS NOT NULL AND student_user_id IS NULL AND admin_user_id IS NULL) OR
        (portal = 'ADMIN'   AND admin_user_id   IS NOT NULL AND student_user_id IS NULL AND creator_user_id IS NULL)
      ))
);
--> statement-breakpoint
CREATE TABLE "support_ticket_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ticket_id" uuid NOT NULL,
	"sender_portal" "account_portal" NOT NULL,
	"student_user_id" uuid,
	"creator_user_id" uuid,
	"admin_user_id" uuid,
	"body" text NOT NULL,
	"is_internal_note" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "support_ticket_msgs_sender_chk" CHECK ((
        (sender_portal = 'STUDENT' AND student_user_id IS NOT NULL AND creator_user_id IS NULL AND admin_user_id IS NULL) OR
        (sender_portal = 'CREATOR' AND creator_user_id IS NOT NULL AND student_user_id IS NULL AND admin_user_id IS NULL) OR
        (sender_portal = 'ADMIN'   AND admin_user_id   IS NOT NULL AND student_user_id IS NULL AND creator_user_id IS NULL)
      ))
);
--> statement-breakpoint
CREATE TABLE "support_tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"portal" "account_portal" NOT NULL,
	"student_user_id" uuid,
	"creator_user_id" uuid,
	"organisation_id" uuid,
	"course_id" uuid,
	"subject" varchar(200) NOT NULL,
	"description" text NOT NULL,
	"status" "support_ticket_status" DEFAULT 'OPEN' NOT NULL,
	"priority" "support_ticket_priority" DEFAULT 'MEDIUM' NOT NULL,
	"assigned_admin_id" uuid,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "support_tickets_opener_chk" CHECK ((
        (portal = 'STUDENT' AND student_user_id IS NOT NULL AND creator_user_id IS NULL) OR
        (portal = 'CREATOR' AND creator_user_id IS NOT NULL AND student_user_id IS NULL)
      ))
);
--> statement-breakpoint
CREATE TABLE "course_daily_metrics" (
	"course_id" uuid NOT NULL,
	"metric_date" date NOT NULL,
	"organisation_id" uuid NOT NULL,
	"page_views" integer DEFAULT 0 NOT NULL,
	"unique_visitors" integer DEFAULT 0 NOT NULL,
	"checkout_starts" integer DEFAULT 0 NOT NULL,
	"enrolments_count" integer DEFAULT 0 NOT NULL,
	"refunds_count" integer DEFAULT 0 NOT NULL,
	"gross_revenue_amount" bigint DEFAULT 0 NOT NULL,
	"creator_earnings_amount" bigint DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "course_daily_metrics_course_id_metric_date_pk" PRIMARY KEY("course_id","metric_date"),
	CONSTRAINT "course_daily_metrics_non_neg_chk" CHECK ("course_daily_metrics"."page_views" >= 0 AND "course_daily_metrics"."enrolments_count" >= 0 AND "course_daily_metrics"."gross_revenue_amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_portal" "account_portal",
	"student_user_id" uuid,
	"creator_user_id" uuid,
	"admin_user_id" uuid,
	"organisation_id" uuid,
	"action" varchar(120) NOT NULL,
	"entity_type" varchar(80) NOT NULL,
	"entity_id" uuid,
	"metadata" jsonb,
	"ip_address" varchar(45),
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "audit_logs_actor_consistency_chk" CHECK ((
        (actor_portal IS NULL    AND student_user_id IS NULL AND creator_user_id IS NULL AND admin_user_id IS NULL) OR
        (actor_portal = 'STUDENT' AND student_user_id IS NOT NULL AND creator_user_id IS NULL AND admin_user_id IS NULL) OR
        (actor_portal = 'CREATOR' AND creator_user_id IS NOT NULL AND student_user_id IS NULL AND admin_user_id IS NULL) OR
        (actor_portal = 'ADMIN'   AND admin_user_id   IS NOT NULL AND student_user_id IS NULL AND creator_user_id IS NULL)
      ))
);
--> statement-breakpoint
CREATE TABLE "course_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"course_id" uuid NOT NULL,
	"reporter_student_id" uuid NOT NULL,
	"reason" "course_report_reason" NOT NULL,
	"details" text NOT NULL,
	"status" "course_report_status" DEFAULT 'OPEN' NOT NULL,
	"reviewed_by_admin_id" uuid,
	"resolution_notes" text,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "platform_settings" (
	"key" varchar(100) PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"description" text,
	"updated_by_admin_id" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "media_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organisation_id" uuid NOT NULL,
	"uploaded_by_user_id" uuid NOT NULL,
	"course_id" uuid,
	"lesson_id" uuid,
	"asset_type" "media_asset_type" NOT NULL,
	"status" "media_asset_status" DEFAULT 'UPLOADING' NOT NULL,
	"storage_provider" varchar(50) NOT NULL,
	"storage_key" text NOT NULL,
	"provider_asset_id" varchar(255),
	"playback_id" varchar(255),
	"file_name" varchar(255) NOT NULL,
	"mime_type" varchar(120) NOT NULL,
	"file_size_bytes" bigint NOT NULL,
	"duration_seconds" integer,
	"is_public" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_assets_size_non_neg_chk" CHECK ("media_assets"."file_size_bytes" >= 0)
);
--> statement-breakpoint
ALTER TABLE "creator_application_reviews" ADD COLUMN "approved_commission_bps" integer;--> statement-breakpoint
ALTER TABLE "course_announcements" ADD CONSTRAINT "course_announcements_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_announcements" ADD CONSTRAINT "course_announcements_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_announcements" ADD CONSTRAINT "course_announcements_author_user_id_creator_users_id_fk" FOREIGN KEY ("author_user_id") REFERENCES "public"."creator_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_student_user_id_student_users_id_fk" FOREIGN KEY ("student_user_id") REFERENCES "public"."student_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_creator_user_id_creator_users_id_fk" FOREIGN KEY ("creator_user_id") REFERENCES "public"."creator_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_admin_user_id_admin_users_id_fk" FOREIGN KEY ("admin_user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_ticket_messages" ADD CONSTRAINT "support_ticket_messages_ticket_id_support_tickets_id_fk" FOREIGN KEY ("ticket_id") REFERENCES "public"."support_tickets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_ticket_messages" ADD CONSTRAINT "support_ticket_messages_student_user_id_student_users_id_fk" FOREIGN KEY ("student_user_id") REFERENCES "public"."student_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_ticket_messages" ADD CONSTRAINT "support_ticket_messages_creator_user_id_creator_users_id_fk" FOREIGN KEY ("creator_user_id") REFERENCES "public"."creator_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_ticket_messages" ADD CONSTRAINT "support_ticket_messages_admin_user_id_admin_users_id_fk" FOREIGN KEY ("admin_user_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_student_user_id_student_users_id_fk" FOREIGN KEY ("student_user_id") REFERENCES "public"."student_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_creator_user_id_creator_users_id_fk" FOREIGN KEY ("creator_user_id") REFERENCES "public"."creator_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_tickets" ADD CONSTRAINT "support_tickets_assigned_admin_id_admin_users_id_fk" FOREIGN KEY ("assigned_admin_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_daily_metrics" ADD CONSTRAINT "course_daily_metrics_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_daily_metrics" ADD CONSTRAINT "course_daily_metrics_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_student_user_id_student_users_id_fk" FOREIGN KEY ("student_user_id") REFERENCES "public"."student_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_creator_user_id_creator_users_id_fk" FOREIGN KEY ("creator_user_id") REFERENCES "public"."creator_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_admin_user_id_admin_users_id_fk" FOREIGN KEY ("admin_user_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_reports" ADD CONSTRAINT "course_reports_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_reports" ADD CONSTRAINT "course_reports_reporter_student_id_student_users_id_fk" FOREIGN KEY ("reporter_student_id") REFERENCES "public"."student_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_reports" ADD CONSTRAINT "course_reports_reviewed_by_admin_id_admin_users_id_fk" FOREIGN KEY ("reviewed_by_admin_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_settings" ADD CONSTRAINT "platform_settings_updated_by_admin_id_admin_users_id_fk" FOREIGN KEY ("updated_by_admin_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_organisation_id_organisations_id_fk" FOREIGN KEY ("organisation_id") REFERENCES "public"."organisations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_uploaded_by_user_id_creator_users_id_fk" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "public"."creator_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "course_announcements_course_pub_idx" ON "course_announcements" USING btree ("course_id","published_at");--> statement-breakpoint
CREATE INDEX "notifications_student_unread_idx" ON "notifications" USING btree ("student_user_id","read_at","created_at");--> statement-breakpoint
CREATE INDEX "notifications_creator_unread_idx" ON "notifications" USING btree ("creator_user_id","read_at","created_at");--> statement-breakpoint
CREATE INDEX "notifications_admin_unread_idx" ON "notifications" USING btree ("admin_user_id","read_at","created_at");--> statement-breakpoint
CREATE INDEX "support_ticket_msgs_ticket_created_idx" ON "support_ticket_messages" USING btree ("ticket_id","created_at");--> statement-breakpoint
CREATE INDEX "support_tickets_status_prio_idx" ON "support_tickets" USING btree ("status","priority");--> statement-breakpoint
CREATE INDEX "support_tickets_student_idx" ON "support_tickets" USING btree ("student_user_id");--> statement-breakpoint
CREATE INDEX "support_tickets_creator_idx" ON "support_tickets" USING btree ("creator_user_id");--> statement-breakpoint
CREATE INDEX "course_daily_metrics_org_date_idx" ON "course_daily_metrics" USING btree ("organisation_id","metric_date");--> statement-breakpoint
CREATE INDEX "audit_logs_entity_idx" ON "audit_logs" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "audit_logs_org_created_idx" ON "audit_logs" USING btree ("organisation_id","created_at");--> statement-breakpoint
CREATE INDEX "audit_logs_action_created_idx" ON "audit_logs" USING btree ("action","created_at");--> statement-breakpoint
CREATE INDEX "course_reports_status_created_idx" ON "course_reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "course_reports_course_idx" ON "course_reports" USING btree ("course_id");--> statement-breakpoint
CREATE UNIQUE INDEX "media_assets_provider_key_uq" ON "media_assets" USING btree ("storage_provider","storage_key");--> statement-breakpoint
CREATE INDEX "media_assets_org_idx" ON "media_assets" USING btree ("organisation_id");--> statement-breakpoint
CREATE INDEX "media_assets_course_idx" ON "media_assets" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "media_assets_lesson_idx" ON "media_assets" USING btree ("lesson_id");