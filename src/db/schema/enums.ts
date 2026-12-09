import { pgEnum } from "drizzle-orm/pg-core";

export const accountPortalEnum = pgEnum("account_portal", [
    "STUDENT",
    "CREATOR",
    "ADMIN",
]);

export const userStatusEnum = pgEnum("user_status", [
    "PENDING_VERIFICATION",
    "ACTIVE",
    "SUSPENDED",
    "DELETED",
]);

export const creatorApplicationStatusEnum = pgEnum(
    "creator_application_status",
    [
        "DRAFT",
        "PENDING",
        "UNDER_REVIEW",
        "NEEDS_CHANGES",
        "APPROVED",
        "REJECTED",
        "WITHDRAWN",
    ]
);

export const applicationReviewDecisionEnum = pgEnum(
    "application_review_decision",
    ["UNDER_REVIEW", "NEEDS_CHANGES", "APPROVED", "REJECTED"]
);

export const organisationStatusEnum = pgEnum("organisation_status", [
    "ACTIVE",
    "SUSPENDED",
    "ARCHIVED",
]);

export const membershipStatusEnum = pgEnum("membership_status", [
    "ACTIVE",
    "SUSPENDED",
    "REMOVED",
]);

export const invitationStatusEnum = pgEnum("invitation_status", [
    "PENDING",
    "ACCEPTED",
    "REJECTED",
    "EXPIRED",
    "REVOKED",
]);

// --- Phase 2: Courses ---
export const courseStatusEnum = pgEnum("course_status", [
    "DRAFT",
    "PUBLISHED",
    "ARCHIVED",
]);

export const courseVisibilityEnum = pgEnum("course_visibility", [
    "PUBLIC",
    "UNLISTED",
    "PRIVATE",
]);

export const courseDifficultyEnum = pgEnum("course_difficulty", [
    "BEGINNER",
    "INTERMEDIATE",
    "ADVANCED",
    "ALL_LEVELS",
]);

export const instructorTypeEnum = pgEnum("instructor_type", [
    "LEAD",
    "CO_INSTRUCTOR",
    "GUEST",
]);

export const lessonContentTypeEnum = pgEnum("lesson_content_type", [
    "VIDEO",
    "TEXT",
    "PDF",
    "CODE",
    "QUIZ",
    "ASSIGNMENT",
]);

export const lessonStatusEnum = pgEnum("lesson_status", [
    "DRAFT",
    "PUBLISHED",
]);

// --- Phase 3: Enrolment & Learning ---
export const enrolmentStatusEnum = pgEnum("enrolment_status", [
    "ACTIVE",
    "COMPLETED",
    "REVOKED",
    "EXPIRED",
]);

// --- Phase 4: Commerce & Financial Ledger ---
export const financialAccountTypeEnum = pgEnum("financial_account_type", [
    "STUDENT_WALLET",
    "ORGANISATION_EARNINGS",
    "PLATFORM_REVENUE",
    "PAYMENT_CLEARING",
]);

export const financialAccountStatusEnum = pgEnum("financial_account_status", [
    "ACTIVE",
    "FROZEN",
    "CLOSED",
]);

export const purchaseStatusEnum = pgEnum("purchase_status", [
    "PENDING",
    "COMPLETED",
    "FAILED",
    "REFUNDED",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
    "WALLET",
    "DIRECT",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
    "PENDING",
    "PROCESSING",
    "SUCCEEDED",
    "FAILED",
    "CANCELLED",
    "REFUNDED",
]);

export const transactionEventTypeEnum = pgEnum("transaction_event_type", [
    "WALLET_TOPUP",
    "COURSE_PURCHASE",
    "REFUND_REVERSAL",
    "CREATOR_PAYOUT",
]);

export const ledgerEntryTypeEnum = pgEnum("ledger_entry_type", [
    "DEBIT",
    "CREDIT",
]);

export const refundStatusEnum = pgEnum("refund_status", [
    "PENDING",
    "COMPLETED",
    "REJECTED",
]);

export const payoutStatusEnum = pgEnum("payout_status", [
    "PENDING",
    "APPROVED",
    "PROCESSING",
    "COMPLETED",
    "REJECTED",
    "FAILED",
]);

// --- Phase 5: Notifications & Support (Domain 6) ---
export const notificationChannelEnum = pgEnum("notification_channel", [
    "IN_APP",
    "EMAIL",
]);

export const supportTicketStatusEnum = pgEnum("support_ticket_status", [
    "OPEN",
    "IN_PROGRESS",
    "WAITING_ON_USER",
    "RESOLVED",
    "CLOSED",
]);

export const supportTicketPriorityEnum = pgEnum("support_ticket_priority", [
    "LOW",
    "MEDIUM",
    "HIGH",
    "URGENT",
]);

// --- Phase 5: Administration & Moderation (Domain 8) ---
export const courseReportReasonEnum = pgEnum("course_report_reason", [
    "SPAM",
    "MISLEADING",
    "COPYRIGHT",
    "INAPPROPRIATE",
    "BROKEN_CONTENT",
    "OTHER",
]);

export const courseReportStatusEnum = pgEnum("course_report_status", [
    "OPEN",
    "UNDER_REVIEW",
    "RESOLVED",
    "DISMISSED",
]);

// --- Phase 5: Media Assets (Domain 9) ---
export const mediaAssetTypeEnum = pgEnum("media_asset_type", [
    "VIDEO",
    "IMAGE",
    "DOCUMENT",
    "AUDIO",
]);

export const mediaAssetStatusEnum = pgEnum("media_asset_status", [
    "UPLOADING",
    "PROCESSING",
    "READY",
    "FAILED",
    "DELETED",
]);
