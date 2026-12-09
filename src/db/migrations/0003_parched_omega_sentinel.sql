DROP INDEX "commission_rules_course_idx";--> statement-breakpoint
ALTER TABLE "commission_rules" ALTER COLUMN "organisation_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "commission_rules" ALTER COLUMN "platform_commission_bps" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "commission_rules" ADD COLUMN "set_by_admin_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "commission_rules" ADD COLUMN "notes" text;--> statement-breakpoint
ALTER TABLE "commission_rules" ADD COLUMN "effective_from" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "commission_rules" ADD CONSTRAINT "commission_rules_set_by_admin_id_admin_users_id_fk" FOREIGN KEY ("set_by_admin_id") REFERENCES "public"."admin_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "commission_rules_active_org_uq" ON "commission_rules" USING btree ("organisation_id") WHERE "commission_rules"."is_active" = true AND "commission_rules"."course_id" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "commission_rules_active_course_uq" ON "commission_rules" USING btree ("course_id") WHERE "commission_rules"."is_active" = true AND "commission_rules"."course_id" IS NOT NULL;