"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ExportLink } from "@/components/transactions/export-link";
import { FilterPanel } from "@/components/transactions/filter-panel";
import { PeriodStepper } from "@/components/transactions/period-stepper";
import { TotalsStrip } from "@/components/transactions/totals-strip";
import { TransactionList } from "@/components/transactions/transaction-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { todayInJakarta } from "@/lib/date";
import { useCycleStartDay } from "@/hooks/use-profile";
import { MIN_TRANSACTION_DATE, type ListTransactionType } from "@/lib/schemas/transaction";
import {
  filtersToUrl,
  parseFilters,
  switchDateMode,
  type ListFilters,
} from "@/lib/transaction-filters";

/** Filters live in the URL so a refresh, back and a pasted link all show the same list. */
export function TransactionsView({ lockedType }: { lockedType?: ListTransactionType }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const cycleStartDay = useCycleStartDay();
  const [draftFrom, setDraftFrom] = useState<string | undefined>();
  const [draftTo, setDraftTo] = useState<string | undefined>();
  const filters = useMemo(() => {
    const parsed = parseFilters(new URLSearchParams(query), todayInJakarta(), cycleStartDay);
    // A locked page ignores any `type` in the URL.
    return lockedType ? { ...parsed, type: lockedType } : parsed;
  }, [query, lockedType, cycleStartDay]);

  // replace, not push: stepping through months must not fill the back stack.
  function setFilters(next: ListFilters) {
    const url = filtersToUrl(lockedType ? { ...next, type: undefined } : next);
    router.replace(`${pathname}?${url}`, { scroll: false });
  }

  function setDateMode(dateMode: "period" | "range") {
    setDraftFrom(undefined);
    setDraftTo(undefined);
    setFilters(switchDateMode(filters, dateMode));
  }

  function setRangeBound(bound: "from" | "to", value: string) {
    const nextFrom = bound === "from" ? value : displayedFrom;
    const nextTo = bound === "to" ? value : displayedTo;
    setDraftFrom(nextFrom);
    setDraftTo(nextTo);
    if (nextFrom && nextTo && nextFrom > nextTo) {
      setFilters({ ...filters, from: undefined, to: undefined });
      return;
    }
    setDraftFrom(undefined);
    setDraftTo(undefined);
    setFilters({ ...filters, from: nextFrom || undefined, to: nextTo || undefined });
  }

  const displayedFrom = draftFrom ?? filters.from ?? "";
  const displayedTo = draftTo ?? filters.to ?? "";
  const rangeError =
    displayedFrom && displayedTo && displayedFrom > displayedTo
      ? "Tanggal mulai harus sebelum atau sama dengan tanggal akhir."
      : undefined;

  return (
    <>
      {filters.dateMode === "range" ? (
        <section className="surface space-y-3 p-4" aria-label="Rentang tanggal transaksi">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => setDateMode("period")}>
              Periode
            </Button>
            <p className="text-sm font-semibold" aria-live="polite">
              Rentang tanggal
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex min-w-0 flex-col gap-1 text-base font-semibold">
              Tanggal mulai
              <Input
                type="date"
                min={MIN_TRANSACTION_DATE}
                max={todayInJakarta()}
                value={displayedFrom}
                aria-invalid={Boolean(rangeError)}
                aria-describedby={rangeError ? "date-range-error" : undefined}
                onChange={(event) => setRangeBound("from", event.target.value)}
              />
            </label>
            <label className="flex min-w-0 flex-col gap-1 text-base font-semibold">
              Tanggal akhir
              <Input
                type="date"
                min={MIN_TRANSACTION_DATE}
                max={todayInJakarta()}
                value={displayedTo}
                aria-invalid={Boolean(rangeError)}
                aria-describedby={rangeError ? "date-range-error" : undefined}
                onChange={(event) => setRangeBound("to", event.target.value)}
              />
            </label>
          </div>
          {rangeError && (
            <p id="date-range-error" className="text-sm font-semibold text-expense" role="alert">
              {rangeError}
            </p>
          )}
        </section>
      ) : (
        <>
          <PeriodStepper
            period={filters.period}
            cycleStartDay={cycleStartDay}
            onChange={(period) => setFilters({ ...filters, period })}
          />
          <Button variant="ghost" onClick={() => setDateMode("range")}>
            Rentang tanggal
          </Button>
        </>
      )}

      <div className="flex flex-wrap gap-2">
        <FilterPanel filters={filters} onChange={setFilters} lockedType={lockedType} />
        <ExportLink filters={filters} />
      </div>

      <TotalsStrip filters={filters} />
      <TransactionList filters={filters} />
    </>
  );
}
