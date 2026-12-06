import { daysBetween, DEFAULT_CYCLE_START_DAY, nextCycleStart, periodOfDate } from "@/lib/period";
import { advanceDate } from "@/lib/recurring-schedule";
import type { ForecastItem, PaydayForecast, RecurringRule } from "@/lib/schemas/recurring";

/**
 * What is committed before the next cycle starts and what is left. The cycle start is the payday
 * boundary (SPEC-period #12), so the projection follows the owner's financial month. A payday rule
 * still reminds the owner to record a salary that is already due. Only expense and saving rules
 * count: income other than the payday is left out to stay conservative (spec Open question #2).
 * An occurrence on the cycle start itself belongs to the next cycle, since the salary is in by then.
 */
export function paydayForecast({
  rules,
  spendable,
  today,
  cycleStartDay = DEFAULT_CYCLE_START_DAY,
}: {
  rules: RecurringRule[];
  spendable: number;
  today: string;
  cycleStartDay?: number;
}): PaydayForecast {
  const active = rules.filter((r) => !r.archivedAt);
  const paydayRule = active.find((r) => r.isPayday);
  if (paydayRule && paydayRule.nextDueDate <= today)
    return { status: "payday_due", ruleId: paydayRule.id, dueDate: paydayRule.nextDueDate };

  const payday = nextCycleStart(periodOfDate(today, cycleStartDay), cycleStartDay);

  const named: (ForecastItem & { name: string })[] = [];
  for (const rule of active) {
    if (rule.type === "income") continue;
    for (let due = rule.nextDueDate; due < payday; due = advanceDate(rule.dayOfMonth, due)) {
      named.push({ ruleId: rule.id, dueDate: due, amount: rule.amount, name: rule.name });
    }
  }
  named.sort(
    (a, b) =>
      a.dueDate.localeCompare(b.dueDate) ||
      a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
  );
  const items = named.map(({ ruleId, dueDate, amount }) => ({ ruleId, dueDate, amount }));
  const committed = items.reduce((sum, i) => sum + i.amount, 0);

  return {
    status: "ok",
    payday,
    daysLeft: Math.max(1, daysBetween(today, payday)),
    spendable,
    committed,
    free: spendable - committed,
    items,
  };
}
