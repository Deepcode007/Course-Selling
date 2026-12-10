CREATE TABLE "admin_auth_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"password" text,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_auth_rate_limits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "creator_auth_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"password" text,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "creator_auth_rate_limits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "creator_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "creator_verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_auth_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"password" text,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_auth_rate_limits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "student_verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP TABLE "auth_accounts";--> statement-breakpoint
DROP TABLE "email_verifications";--> statement-breakpoint
DROP TABLE "password_reset_tokens";--> statement-breakpoint
DROP TABLE "sessions";--> statement-breakpoint
ALTER TABLE "creator_users" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';--> statement-breakpoint
ALTER TABLE "student_users" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';--> statement-breakpoint
ALTER TABLE "admin_users" ADD COLUMN "avatar_url" text;--> statement-breakpoint
ALTER TABLE "admin_users" ADD COLUMN "email_verified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "creator_users" ADD COLUMN "email_verified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "student_users" ADD COLUMN "email_verified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "admin_auth_accounts" ADD CONSTRAINT "admin_auth_accounts_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_sessions" ADD CONSTRAINT "admin_sessions_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "creator_auth_accounts" ADD CONSTRAINT "creator_auth_accounts_user_id_creator_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."creator_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "creator_sessions" ADD CONSTRAINT "creator_sessions_user_id_creator_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."creator_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_auth_accounts" ADD CONSTRAINT "student_auth_accounts_user_id_student_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."student_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_sessions" ADD CONSTRAINT "student_sessions_user_id_student_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."student_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "admin_auth_accounts_provider_uq" ON "admin_auth_accounts" USING btree ("provider_id","account_id");--> statement-breakpoint
CREATE INDEX "admin_auth_accounts_user_idx" ON "admin_auth_accounts" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_auth_rate_limits_key_uq" ON "admin_auth_rate_limits" USING btree ("key");--> statement-breakpoint
CREATE INDEX "admin_auth_rate_limits_last_request_idx" ON "admin_auth_rate_limits" USING btree ("last_request");--> statement-breakpoint
CREATE UNIQUE INDEX "admin_sessions_token_uq" ON "admin_sessions" USING btree ("token");--> statement-breakpoint
CREATE INDEX "admin_sessions_user_idx" ON "admin_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "admin_verifications_identifier_idx" ON "admin_verifications" USING btree ("identifier");--> statement-breakpoint
CREATE UNIQUE INDEX "creator_auth_accounts_provider_uq" ON "creator_auth_accounts" USING btree ("provider_id","account_id");--> statement-breakpoint
CREATE INDEX "creator_auth_accounts_user_idx" ON "creator_auth_accounts" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "creator_auth_rate_limits_key_uq" ON "creator_auth_rate_limits" USING btree ("key");--> statement-breakpoint
CREATE INDEX "creator_auth_rate_limits_last_request_idx" ON "creator_auth_rate_limits" USING btree ("last_request");--> statement-breakpoint
CREATE UNIQUE INDEX "creator_sessions_token_uq" ON "creator_sessions" USING btree ("token");--> statement-breakpoint
CREATE INDEX "creator_sessions_user_idx" ON "creator_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "creator_verifications_identifier_idx" ON "creator_verifications" USING btree ("identifier");--> statement-breakpoint
CREATE UNIQUE INDEX "student_auth_accounts_provider_uq" ON "student_auth_accounts" USING btree ("provider_id","account_id");--> statement-breakpoint
CREATE INDEX "student_auth_accounts_user_idx" ON "student_auth_accounts" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "student_auth_rate_limits_key_uq" ON "student_auth_rate_limits" USING btree ("key");--> statement-breakpoint
CREATE INDEX "student_auth_rate_limits_last_request_idx" ON "student_auth_rate_limits" USING btree ("last_request");--> statement-breakpoint
CREATE UNIQUE INDEX "student_sessions_token_uq" ON "student_sessions" USING btree ("token");--> statement-breakpoint
CREATE INDEX "student_sessions_user_idx" ON "student_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "student_verifications_identifier_idx" ON "student_verifications" USING btree ("identifier");--> statement-breakpoint
ALTER TABLE "admin_users" DROP COLUMN "password_hash";--> statement-breakpoint
ALTER TABLE "creator_users" DROP COLUMN "password_hash";--> statement-breakpoint
ALTER TABLE "creator_users" DROP COLUMN "email_verified_at";--> statement-breakpoint
ALTER TABLE "student_users" DROP COLUMN "password_hash";--> statement-breakpoint
ALTER TABLE "student_users" DROP COLUMN "email_verified_at";--> statement-breakpoint

-- A wallet belongs to the student across the platform. Create it in the same
-- database transaction as the student, including Better Auth registration.
CREATE FUNCTION provision_student_wallet() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO financial_accounts (account_type, student_user_id, currency)
    VALUES ('STUDENT_WALLET', NEW.id, 'INR');
    RETURN NEW;
END;
$$;--> statement-breakpoint
CREATE TRIGGER student_users_provision_wallet
AFTER INSERT ON student_users
FOR EACH ROW EXECUTE FUNCTION provision_student_wallet();--> statement-breakpoint
INSERT INTO financial_accounts (account_type, student_user_id, currency)
SELECT 'STUDENT_WALLET', id, 'INR' FROM student_users
ON CONFLICT DO NOTHING;
