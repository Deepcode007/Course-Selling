import { relations, sql } from "drizzle-orm";
import
{
    bigint,
    check,
    date,
    index,
    integer,
    pgTable,
    primaryKey,
    timestamp,
    uuid,
} from "drizzle-orm/pg-core";
import { courses } from "./courses";
import { organisations } from "./organisations";

// Daily pre-aggregated course funnel & revenue metrics for fast Creator/Admin dashboards
export const courseDailyMetrics = pgTable(
    "course_daily_metrics",
    {
        courseId: uuid("course_id")
            .notNull()
            .references(() => courses.id, { onDelete: "cascade" }),
        metricDate: date("metric_date").notNull(), // YYYY-MM-DD (UTC)
        organisationId: uuid("organisation_id")
            .notNull()
            .references(() => organisations.id, { onDelete: "cascade" }),
        pageViews: integer("page_views").default(0).notNull(),
        uniqueVisitors: integer("unique_visitors").default(0).notNull(),
        checkoutStarts: integer("checkout_starts").default(0).notNull(),
        enrolmentsCount: integer("enrolments_count").default(0).notNull(),
        refundsCount: integer("refunds_count").default(0).notNull(),
        grossRevenueAmount: bigint("gross_revenue_amount", { mode: "number" })
            .default(0)
            .notNull(),
        creatorEarningsAmount: bigint("creator_earnings_amount", { mode: "number" })
            .default(0)
            .notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [
        primaryKey({ columns: [table.courseId, table.metricDate] }),
        index("course_daily_metrics_org_date_idx").on(
            table.organisationId,
            table.metricDate
        ),
        check(
            "course_daily_metrics_non_neg_chk",
            sql`${table.pageViews} >= 0 AND ${table.enrolmentsCount} >= 0 AND ${table.grossRevenueAmount} >= 0`
        ),
    ]
);

export const courseDailyMetricsRelations = relations(
    courseDailyMetrics,
    ({ one }) => ({
        course: one(courses, {
            fields: [courseDailyMetrics.courseId],
            references: [courses.id],
        }),
        organisation: one(organisations, {
            fields: [courseDailyMetrics.organisationId],
            references: [organisations.id],
        }),
    })
);
