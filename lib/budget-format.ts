import { budgetStatus } from "@/lib/budget-status";
import {
  DEFAULT_CYCLE_START_DAY,
  formatPeriodLabel,
  parsePeriod,
  periodOfDate,
} from "@/lib/period";
import { filtersToUrl } from "@/lib/transaction-filters";
import { archiveLabel } from "@/lib/archived";
import type { BudgetGroup, BudgetPeriod } from "@/lib/schemas/budget";
import type { BudgetStatus, BudgetUsageItem } from "@/lib/schemas/budget-usage";
import type { Category, SpendingType } from "@/lib/schemas/category";

/** `?period=` from the page URL; anything the API would reject falls back to the current cycle. */
export function budgetPeriodFromParam(
  value: string | null,
  today: string,
  cycleStartDay = DEFAULT_CYCLE_START_DAY,
): BudgetPeriod {
  const current = periodOfDate(today, cycleStartDay);
  return parsePeriod(value, { modes: ["month"], today, max: current, fallback: current });
}

const STATUS_LABEL: Record<BudgetStatus, string | null> = {
  none: null,
  ok: null,
  warning: "Hampir habis",
  over: "Melebihi budget",
};

/** Budgets carry over until changed, so only a past cycle can be empty "for that month". */
export function emptyBudgetMessage(
  period: BudgetPeriod,
  today: string,
  cycleStartDay = DEFAULT_CYCLE_START_DAY,
) {
  return period === periodOfDate(today, cycleStartDay)
    ? "Belum ada budget. Budget yang kamu buat berlaku tiap bulan sampai diubah."
    : `Tidak ada budget yang berlaku di ${formatPeriodLabel(period)}.`;
}

/** `percent` rounds down, so a little spending would read as an empty 0%; show "<1%" and a sliver. */
export function usedPercent(spent: number, percent: number | null) {
  if (spent > 0 && percent === 0) return { bar: 1, text: "<1%" };
  return { bar: percent, text: percent === null ? null : `${percent}%` };
}

export function statusLabel(status: BudgetStatus) {
  return STATUS_LABEL[status];
}

/** A group's bar measures only the spending that has a budget; the rest is shown as "tanpa budget". */
export function groupStatus(group: BudgetGroup) {
  const budgetedSpent = group.spent - group.unbudgetedSpent;
  return { budgetedSpent, ...budgetStatus(group.budget > 0 ? group.budget : null, budgetedSpent) };
}

/** Same URL dashboard's Budget Summary links to. */
export function budgetTransactionsHref(period: BudgetPeriod, categoryId: string) {
  return `/transactions?${filtersToUrl({ period, type: "expense", categoryId })}`;
}

export type BudgetCategoryOption =
  | { id: string; name: string; status: "free" | "own" }
  | { id: string; name: string; status: "taken"; takenBy: string };

/**
 * The categories a budget of `spendingType` can pick this month, by name. `taken` ones belong to
 * another budget (the server rejects them); archived ones appear only when the budget has them.
 */
export function budgetCategoryOptions({
  categories,
  usage,
  budgetId,
  spendingType,
}: {
  categories: Category[];
  usage: {
    items: (Pick<BudgetUsageItem, "budgetId" | "name"> & {
      categories: { categoryId: string }[];
    })[];
  };
  budgetId?: string;
  spendingType: SpendingType;
}): BudgetCategoryOption[] {
  const holderOf = new Map(
    usage.items.flatMap((item) => item.categories.map((c) => [c.categoryId, item] as const)),
  );
  const options: BudgetCategoryOption[] = [];
  for (const c of categories) {
    if (c.kind !== "spending" || c.spendingType !== spendingType) continue;
    const holder = holderOf.get(c.id);
    if (holder && holder.budgetId === budgetId) {
      options.push({ id: c.id, name: archiveLabel(c), status: "own" });
      continue;
    }
    if (c.archivedAt) continue;
    options.push(
      holder
        ? { id: c.id, name: c.name, status: "taken", takenBy: holder.name }
        : { id: c.id, name: c.name, status: "free" },
    );
  }
  return options.sort((a, b) => a.name.localeCompare(b.name, "id", { sensitivity: "base" }));
}

type BudgetFields = { name: string; amount: number; categoryIds: string[] };

/** The fields an edit changed, so a PATCH never rewrites what the user left alone. */
export function budgetPatch(initial: BudgetFields, next: BudgetFields): Partial<BudgetFields> {
  const patch: Partial<BudgetFields> = {};
  if (next.name.trim() !== initial.name) patch.name = next.name;
  if (next.amount !== initial.amount) patch.amount = next.amount;
  const before = new Set(initial.categoryIds);
  if (next.categoryIds.length !== before.size || next.categoryIds.some((id) => !before.has(id)))
    patch.categoryIds = next.categoryIds;
  return patch;
}
