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
