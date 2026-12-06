import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, transactions } from "@/db/schema";
import { dashboardMode, dashboardRanges } from "@/lib/dashboard-period";
import { addDays, addMonths, cycleStart, DEFAULT_CYCLE_START_DAY } from "@/lib/period";
import type { SpendingType } from "@/lib/schemas/category";
import type {
  DashboardMode,
  DashboardPeriod,
  DashboardSummary,
  DashboardTotals,
  DateRange,
} from "@/lib/schemas/dashboard";
import { transactionTotals } from "@/lib/server/queries/transaction-totals";
import { transactionWhere } from "@/lib/server/transactions";

/**
 * Expense per day or per cycle. The series runs over `timestamp` (not `timestamptz`) and labels
 * come from `to_char`, so no time zone can shift a day; year buckets are cycle starts, not month starts.
 */
async function expenseActivity(
  userId: string,
  { from, to }: DateRange,
  mode: DashboardMode,
  cycleStartDay: number,
) {
  if (mode === "year") {
    const y = from.slice(0, 4);
    const starts = Array.from({ length: 13 }, (_, i) =>
      cycleStart(addMonths(`${y}-01`, i), cycleStartDay),
    );
    const buckets = starts
      .slice(0, 12)
      .map((start, i) => ({ start, end: starts[i + 1] }))
      .filter((b) => b.start <= to)
      .map((b) => ({
        ...b,
        end: b.end > addDays(to, 1) ? addDays(to, 1) : b.end,
      }));
    const values = sql.raw(buckets.map((b) => `('${b.start}'::date, '${b.end}'::date)`).join(", "));
    const rows = await db.execute<{ bucket: string; expense: string }>(sql`
      select to_char(b.start, 'YYYY-MM-DD') as bucket, coalesce(sum(t.amount), 0)::bigint as expense
      from (values ${values}) as b(start, "end")
      left join ${transactions} t
        on t.user_id = ${userId}
        and t.type = 'expense'
        and t.deleted_at is null
        and t.date >= b.start
        and t.date < b."end"
      group by b.start
      order by b.start
    `);
    return rows.map((row) => ({ bucket: row.bucket.slice(0, 7), expense: Number(row.expense) }));
  }

  const rows = await db.execute<{ bucket: string; expense: string }>(sql`
    select to_char(b.start, 'YYYY-MM-DD') as bucket, coalesce(sum(t.amount), 0)::bigint as expense
    from generate_series(${from}::timestamp, ${to}::timestamp, interval '1 day') as b(start)
    left join ${transactions} t
      on t.user_id = ${userId}
      and t.type = 'expense'
      and t.deleted_at is null
      and t.date = b.start::date
    group by b.start
    order by b.start
  `);
  return rows.map((row) => ({ bucket: row.bucket, expense: Number(row.expense) }));
}

async function totalsWithNet(userId: string, range: DateRange): Promise<DashboardTotals> {
  const totals = await transactionTotals(userId, range);
  return { ...totals, net: totals.income - totals.expense - totals.saving };
}

async function expenseByCategory(userId: string, range: DateRange) {
  const amount = sql<number>`sum(${transactions.amount})::bigint`.mapWith(Number);
  const rows = await db
    .select({ categoryId: categories.id, spendingType: categories.spendingType, amount })
    .from(transactions)
    .innerJoin(
      categories,
      and(eq(categories.id, transactions.categoryId), eq(categories.userId, userId)),
    )
    .where(transactionWhere(userId, { ...range, type: "expense" }))
    .groupBy(categories.id, categories.spendingType)
    .having(sql`sum(${transactions.amount}) > 0`)
    .orderBy(desc(amount), asc(categories.id));
  return rows.map((row) => ({ ...row, spendingType: row.spendingType as SpendingType }));
}

/** `today` is a parameter so tests can pin it; the route passes `todayInJakarta()`. */
export async function dashboardSummary(
  userId: string,
  period: DashboardPeriod,
  today: string,
  cycleStartDay = DEFAULT_CYCLE_START_DAY,
): Promise<DashboardSummary> {
  const { range, previous } = dashboardRanges(period, today, cycleStartDay);
  const [totals, previousTotals, activity, byCategory] = await Promise.all([
    totalsWithNet(userId, range),
    totalsWithNet(userId, previous.range),
    expenseActivity(userId, range, dashboardMode(period), cycleStartDay),
    expenseByCategory(userId, range),
  ]);
  return { period, range, previous, totals, previousTotals, activity, categories: byCategory };
}
