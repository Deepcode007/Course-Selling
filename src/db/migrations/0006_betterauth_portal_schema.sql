CREATE TABLE "admin_two_factors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"secret" text NOT NULL,
	"backup_codes" text NOT NULL,
	"verified" boolean DEFAULT true NOT NULL,
	"failed_verification_count" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "admin_auth_accounts" RENAME TO "admin_accounts";--> statement-breakpoint
ALTER TABLE "creator_auth_accounts" RENAME TO "creator_accounts";--> statement-breakpoint
ALTER TABLE "student_auth_accounts" RENAME TO "student_accounts";--> statement-breakpoint
ALTER TABLE "admin_users" RENAME COLUMN "mfa_enabled" TO "two_factor_enabled";--> statement-breakpoint
ALTER TABLE "admin_accounts" RENAME CONSTRAINT "admin_auth_accounts_pkey" TO "admin_accounts_pkey";--> statement-breakpoint
ALTER TABLE "creator_accounts" RENAME CONSTRAINT "creator_auth_accounts_pkey" TO "creator_accounts_pkey";--> statement-breakpoint
ALTER TABLE "student_accounts" RENAME CONSTRAINT "student_auth_accounts_pkey" TO "student_accounts_pkey";--> statement-breakpoint
ALTER TABLE "admin_accounts" RENAME CONSTRAINT "admin_auth_accounts_user_id_admin_users_id_fk" TO "admin_accounts_user_id_admin_users_id_fk";--> statement-breakpoint
ALTER TABLE "creator_accounts" RENAME CONSTRAINT "creator_auth_accounts_user_id_creator_users_id_fk" TO "creator_accounts_user_id_creator_users_id_fk";--> statement-breakpoint
ALTER TABLE "student_accounts" RENAME CONSTRAINT "student_auth_accounts_user_id_student_users_id_fk" TO "student_accounts_user_id_student_users_id_fk";--> statement-breakpoint
ALTER INDEX "admin_auth_accounts_provider_uq" RENAME TO "admin_accounts_provider_uq";--> statement-breakpoint
ALTER INDEX "admin_auth_accounts_user_idx" RENAME TO "admin_accounts_user_idx";--> statement-breakpoint
ALTER INDEX "creator_auth_accounts_provider_uq" RENAME TO "creator_accounts_provider_uq";--> statement-breakpoint
ALTER INDEX "creator_auth_accounts_user_idx" RENAME TO "creator_accounts_user_idx";--> statement-breakpoint
ALTER INDEX "student_auth_accounts_provider_uq" RENAME TO "student_accounts_provider_uq";--> statement-breakpoint
ALTER INDEX "student_auth_accounts_user_idx" RENAME TO "student_accounts_user_idx";--> statement-breakpoint
ALTER TABLE "admin_users" ALTER COLUMN "email_verified" SET DEFAULT true;--> statement-breakpoint
ALTER TABLE "admin_two_factors" ADD CONSTRAINT "admin_two_factors_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_two_factors_user_idx" ON "admin_two_factors" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "admin_two_factors_secret_idx" ON "admin_two_factors" USING btree ("secret");--> statement-breakpoint
-- The legacy schema did not store the BetterAuth-encrypted secret and backup codes.
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM "admin_users" WHERE "two_factor_enabled" OR "mfa_secret" IS NOT NULL) THEN
        RAISE EXCEPTION 'Legacy admin MFA must be migrated before replacing its storage';
    END IF;
END $$;--> statement-breakpoint
ALTER TABLE "admin_users" DROP COLUMN "mfa_secret";
