import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { financialAccounts, ledgerEntries } from "@/db/schema";

export function listStudentWallets(studentId: string)
{
    return db.select({
        currency: financialAccounts.currency,
        balance: sql<string>`coalesce(sum(case when ${ledgerEntries.entryType} = 'CREDIT'
            then ${ledgerEntries.amount} else -${ledgerEntries.amount} end), 0)::text`,
    })
        .from(financialAccounts)
        .leftJoin(ledgerEntries, eq(ledgerEntries.financialAccountId, financialAccounts.id))
        .where(and(
            eq(financialAccounts.studentUserId, studentId),
            eq(financialAccounts.accountType, "STUDENT_WALLET"),
        ))
        .groupBy(financialAccounts.id);
}

export function formatWalletBalance(amount: string, currency: string)
{
    const formatter = new Intl.NumberFormat("en-IN", { style: "currency", currency });
    const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
    if (digits === 0) return formatter.format(BigInt(amount));

    const sign = amount.startsWith("-") ? "-" : "";
    const padded = amount.slice(sign.length).padStart(digits + 1, "0");
    const decimal = `${sign}${padded.slice(0, -digits)}.${padded.slice(-digits)}` as `${number}`;
    return formatter.format(decimal);
}
