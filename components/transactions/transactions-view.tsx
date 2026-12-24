"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarRangeIcon } from "lucide-react";
import { ExportLink } from "@/components/transactions/export-link";
import { FilterPanel } from "@/components/transactions/filter-panel";
import { PeriodStepper } from "@/components/transactions/period-stepper";
import { TotalsStrip } from "@/components/transactions/totals-strip";
import { TransactionList } from "@/components/transactions/transaction-list";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { DateField } from "@/components/forms/date-field";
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
  const [draftRange, setDraftRange] = useState<{ from: string; to: string }>();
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
    setDraftRange(undefined);
    setFilters(switchDateMode(filters, dateMode));
  }

  function setRangeBound(bound: "from" | "to", value: string) {
    const nextRange = {
      from: bound === "from" ? value : displayedFrom,
      to: bound === "to" ? value : displayedTo,
    };
    setDraftRange(nextRange);
    if (nextRange.from && nextRange.to && nextRange.from > nextRange.to) {
      setFilters({ ...filters, from: undefined, to: undefined });
      return;
    }
    setDraftRange(undefined);
    setFilters({ ...filters, from: nextRange.from || undefined, to: nextRange.to || undefined });
  }

  const displayedFrom = draftRange?.from ?? filters.from ?? "";
  const displayedTo = draftRange?.to ?? filters.to ?? "";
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
            <Label htmlFor="transaction-range-from" className="min-w-0 flex-col items-start gap-1">
              Tanggal mulai
              <DateField
                id="transaction-range-from"
                min={MIN_TRANSACTION_DATE}
                max={todayInJakarta()}
                value={displayedFrom}
                invalid={Boolean(rangeError)}
                describedBy={rangeError ? "date-range-error" : undefined}
                onChange={(value) => setRangeBound("from", value)}
              />
            </Label>
            <Label htmlFor="transaction-range-to" className="min-w-0 flex-col items-start gap-1">
              Tanggal akhir
              <DateField
                id="transaction-range-to"
                min={MIN_TRANSACTION_DATE}
                max={todayInJakarta()}
                value={displayedTo}
                invalid={Boolean(rangeError)}
                describedBy={rangeError ? "date-range-error" : undefined}
                onChange={(value) => setRangeBound("to", value)}
              />
            </Label>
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
        </>
      )}

      <div className="flex gap-2">
        <FilterPanel filters={filters} onChange={setFilters} lockedType={lockedType} />
        <ExportLink filters={filters} />

        {filters.dateMode !== "range" && (
          <Button
            variant="outline"
            size="icon"
            aria-label="Rentang tanggal"
            title="Rentang tanggal"
            onClick={() => setDateMode("range")}
          >
            <CalendarRangeIcon aria-hidden="true" />
          </Button>
        )}
      </div>

      <TotalsStrip filters={filters} />
      <TransactionList filters={filters} />
    </>
  );
}
