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
import { courses } from "./courses";
import
{
    financialAccountStatusEnum,
    financialAccountTypeEnum,
    ledgerEntryTypeEnum,
    paymentMethodEnum,
    paymentStatusEnum,
    payoutStatusEnum,
    purchaseStatusEnum,
    refundStatusEnum,
    transactionEventTypeEnum,
} from "./enums";
import { adminUsers, creatorUsers, studentUsers } from "./identity";
import { organisations } from "./organisations";

export const financialAccounts = pgTable(
    "financial_accounts",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        accountType: financialAccountTypeEnum("account_type").notNull(),
        studentUserId: uuid("student_user_id").references(() => studentUsers.id, {
            onDelete: "restrict",
        }),
        organisationId: uuid("organisation_id").references(() => organisations.id, {
            onDelete: "restrict",
        }),
        currency: varchar("currency", { length: 3 }).default("INR").notNull(),
        status: financialAccountStatusEnum("status").default("ACTIVE").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        // Enforce exact owner match per account type
        check(
            "financial_accounts_owner_chk",
            sql`(
        (account_type = 'STUDENT_WALLET'        AND student_user_id IS NOT NULL AND organisation_id IS NULL) OR
        (account_type = 'ORGANISATION_EARNINGS' AND organisation_id IS NOT NULL AND student_user_id IS NULL) OR
        (account_type IN ('PLATFORM_REVENUE', 'PAYMENT_CLEARING') AND student_user_id IS NULL AND organisation_id IS NULL)
      )`
        ),
        uniqueIndex("fin_acct_student_curr_uq")
            .on(table.studentUserId, table.currency)
            .where(sql`${table.accountType} = 'STUDENT_WALLET'`),
        uniqueIndex("fin_acct_org_curr_uq")
            .on(table.organisationId, table.currency)
            .where(sql`${table.accountType} = 'ORGANISATION_EARNINGS'`),
        uniqueIndex("fin_acct_system_curr_uq")
            .on(table.accountType, table.currency)
            .where(
                sql`${table.accountType} IN ('PLATFORM_REVENUE', 'PAYMENT_CLEARING')`
            ),
    ]
);

// Configurable commission split
export const commissionRules = pgTable(
    "commission_rules",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        organisationId: uuid("organisation_id")
            .notNull()
            .references(() => organisations.id, { onDelete: "cascade" }),
        // NULL = org-wide rule; set = optional override for a specific course
        courseId: uuid("course_id").references(() => courses.id, {
            onDelete: "cascade",
        }),
        // Required — no default. Basis points: 1000 = 10%, 1500 = 15%, 2000 = 20%
        platformCommissionBps: integer("platform_commission_bps").notNull(),
        setByAdminId: uuid("set_by_admin_id")
            .notNull()
            .references(() => adminUsers.id, { onDelete: "restrict" }),
        notes: text("notes"), // e.g. "Launch partner 10% deal"
        isActive: boolean("is_active").default(true).notNull(),
        effectiveFrom: timestamp("effective_from", { withTimezone: true })
            .defaultNow()
            .notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        check(
            "commission_bps_range_chk",
            sql`${table.platformCommissionBps} >= 0 AND ${table.platformCommissionBps} <= 10000`
        ),
        // Guarantees at most ONE active org-wide commission rule
        uniqueIndex("commission_rules_active_org_uq")
            .on(table.organisationId)
            .where(sql`${table.isActive} = true AND ${table.courseId} IS NULL`),
        // Guarantees at most ONE active override per course
        uniqueIndex("commission_rules_active_course_uq")
            .on(table.courseId)
            .where(sql`${table.isActive} = true AND ${table.courseId} IS NOT NULL`),
        index("commission_rules_org_idx").on(table.organisationId),
    ]
);

// Commercial snapshot at purchase time (unaffected by later price/commission edits)
export const purchases = pgTable(
    "purchases",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        studentUserId: uuid("student_user_id")
            .notNull()
            .references(() => studentUsers.id, { onDelete: "restrict" }),
        courseId: uuid("course_id")
            .notNull()
            .references(() => courses.id, { onDelete: "restrict" }),
        organisationId: uuid("organisation_id")
            .notNull()
            .references(() => organisations.id, { onDelete: "restrict" }),
        grossAmount: bigint("gross_amount", { mode: "number" }).notNull(),
        platformCommissionBps: integer("platform_commission_bps").notNull(),
        platformCommissionAmount: bigint("platform_commission_amount", {
            mode: "number",
        }).notNull(),
        creatorEarningsAmount: bigint("creator_earnings_amount", {
            mode: "number",
        }).notNull(),
        currency: varchar("currency", { length: 3 }).default("INR").notNull(),
        status: purchaseStatusEnum("status").default("PENDING").notNull(),
        completedAt: timestamp("completed_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        index("purchases_student_created_idx").on(
            table.studentUserId,
            table.createdAt
        ),
        index("purchases_org_created_idx").on(
            table.organisationId,
            table.createdAt
        ),
        check(
            "purchases_split_balance_chk",
            sql`${table.grossAmount} >= 0 AND ${table.platformCommissionAmount} + ${table.creatorEarningsAmount} = ${table.grossAmount}`
        ),
    ]
);

export const payments = pgTable(
    "payments",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        purchaseId: uuid("purchase_id").references(() => purchases.id, {
            onDelete: "restrict",
        }),
        studentUserId: uuid("student_user_id")
            .notNull()
            .references(() => studentUsers.id, { onDelete: "restrict" }),
        paymentMethod: paymentMethodEnum("payment_method").notNull(),
        amount: bigint("amount", { mode: "number" }).notNull(),
        currency: varchar("currency", { length: 3 }).default("INR").notNull(),
        status: paymentStatusEnum("status").default("PENDING").notNull(),
        idempotencyKey: varchar("idempotency_key", { length: 128 }).notNull(),
        providerReference: varchar("provider_reference", { length: 255 }),
        failureReason: text("failure_reason"),
        completedAt: timestamp("completed_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        uniqueIndex("payments_idempotency_key_uq").on(table.idempotencyKey),
        uniqueIndex("payments_provider_ref_uq")
            .on(table.providerReference)
            .where(sql`${table.providerReference} IS NOT NULL`),
        index("payments_purchase_status_idx").on(table.purchaseId, table.status),
        check("payments_amount_positive_chk", sql`${table.amount} > 0`),
    ]
);

export const transactions = pgTable(
    "transactions",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        eventType: transactionEventTypeEnum("event_type").notNull(),
        purchaseId: uuid("purchase_id").references(() => purchases.id, {
            onDelete: "restrict",
        }),
        paymentId: uuid("payment_id").references(() => payments.id, {
            onDelete: "restrict",
        }),
        idempotencyKey: varchar("idempotency_key", { length: 128 }).notNull(),
        description: text("description"),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        uniqueIndex("transactions_idempotency_key_uq").on(table.idempotencyKey),
        index("transactions_event_created_idx").on(
            table.eventType,
            table.createdAt
        ),
    ]
);

// IMMUTABLE double-entry ledger: never UPDATE or DELETE; reverse via a new transaction
export const ledgerEntries = pgTable(
    "ledger_entries",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        transactionId: uuid("transaction_id")
            .notNull()
            .references(() => transactions.id, { onDelete: "restrict" }),
        financialAccountId: uuid("financial_account_id")
            .notNull()
            .references(() => financialAccounts.id, { onDelete: "restrict" }),
        entryType: ledgerEntryTypeEnum("entry_type").notNull(),
        amount: bigint("amount", { mode: "number" }).notNull(),
        currency: varchar("currency", { length: 3 }).default("INR").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        index("ledger_entries_acct_created_idx").on(
            table.financialAccountId,
            table.createdAt
        ),
        index("ledger_entries_tx_idx").on(table.transactionId),
        check("ledger_entries_amount_positive_chk", sql`${table.amount} > 0`),
    ]
);

// Decision 1A: completing a refund posts a REFUND_REVERSAL transaction and revokes enrolment
export const refunds = pgTable(
    "refunds",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        purchaseId: uuid("purchase_id")
            .notNull()
            .references(() => purchases.id, { onDelete: "restrict" }),
        reversalTransactionId: uuid("reversal_transaction_id").references(
            () => transactions.id,
            { onDelete: "restrict" }
        ),
        amount: bigint("amount", { mode: "number" }).notNull(),
        currency: varchar("currency", { length: 3 }).default("INR").notNull(),
        reason: text("reason").notNull(),
        status: refundStatusEnum("status").default("PENDING").notNull(),
        processedByAdminId: uuid("processed_by_admin_id").references(
            () => adminUsers.id,
            { onDelete: "restrict" }
        ),
        processedAt: timestamp("processed_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        index("refunds_purchase_idx").on(table.purchaseId),
        check("refunds_amount_positive_chk", sql`${table.amount} > 0`),
    ]
);

export const payoutRequests = pgTable(
    "payout_requests",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        organisationId: uuid("organisation_id")
            .notNull()
            .references(() => organisations.id, { onDelete: "restrict" }),
        requestedByUserId: uuid("requested_by_user_id")
            .notNull()
            .references(() => creatorUsers.id, { onDelete: "restrict" }),
        amount: bigint("amount", { mode: "number" }).notNull(),
        currency: varchar("currency", { length: 3 }).default("INR").notNull(),
        status: payoutStatusEnum("status").default("PENDING").notNull(),
        reviewedByAdminId: uuid("reviewed_by_admin_id").references(
            () => adminUsers.id,
            { onDelete: "restrict" }
        ),
        reviewNotes: text("review_notes"),
        reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
        createdAt: timestamp("created_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        index("payout_requests_org_status_idx").on(
            table.organisationId,
            table.status
        ),
        check("payout_requests_amount_positive_chk", sql`${table.amount} > 0`),
    ]
);

export const payouts = pgTable(
    "payouts",
    {
        id: uuid("id").defaultRandom().primaryKey(),
        payoutRequestId: uuid("payout_request_id")
            .notNull()
            .references(() => payoutRequests.id, { onDelete: "restrict" }),
        transactionId: uuid("transaction_id")
            .notNull()
            .references(() => transactions.id, { onDelete: "restrict" }),
        amount: bigint("amount", { mode: "number" }).notNull(),
        currency: varchar("currency", { length: 3 }).default("INR").notNull(),
        providerReference: varchar("provider_reference", { length: 255 }),
        completedAt: timestamp("completed_at", { withTimezone: true })
            .defaultNow()
            .notNull(),
    },
    (table) => [
        uniqueIndex("payouts_request_uq").on(table.payoutRequestId),
        uniqueIndex("payouts_transaction_uq").on(table.transactionId),
        check("payouts_amount_positive_chk", sql`${table.amount} > 0`),
    ]
);

export const purchasesRelations = relations(purchases, ({ one, many }) => ({
    student: one(studentUsers, {
        fields: [purchases.studentUserId],
        references: [studentUsers.id],
    }),
    course: one(courses, {
        fields: [purchases.courseId],
        references: [courses.id],
    }),
    organisation: one(organisations, {
        fields: [purchases.organisationId],
        references: [organisations.id],
    }),
    payments: many(payments),
    refunds: many(refunds),
}));

export const transactionsRelations = relations(transactions, ({ many }) => ({
    ledgerEntries: many(ledgerEntries),
}));

export const ledgerEntriesRelations = relations(ledgerEntries, ({ one }) => ({
    transaction: one(transactions, {
        fields: [ledgerEntries.transactionId],
        references: [transactions.id],
    }),
    financialAccount: one(financialAccounts, {
        fields: [ledgerEntries.financialAccountId],
        references: [financialAccounts.id],
    }),
}));
