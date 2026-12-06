"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { todayInJakarta } from "@/lib/date";
import { useCycleStartDay } from "@/hooks/use-profile";
import type { BudgetPeriod } from "@/lib/schemas/budget";
import { formatCycleRange, formatPeriodLabel, periodOfDate, shiftPeriod } from "@/lib/period";

export function MonthStepper({
  period,
  onChange,
}: {
  period: BudgetPeriod;
  onChange: (period: BudgetPeriod) => void;
}) {
  const previous = shiftPeriod(period, -1);
  const next = shiftPeriod(period, 1);
  const cycleStartDay = useCycleStartDay();
  const today = todayInJakarta();
  const range = formatCycleRange(period, cycleStartDay);

  return (
    <div className="surface flex min-w-0 flex-1 items-center justify-between gap-1 p-1.5">
      <Button
        variant="secondary"
        size="icon"
        className="shrink-0"
        aria-label="Bulan sebelumnya"
        disabled={previous === period}
        onClick={() => onChange(previous)}
      >
        <ChevronLeftIcon aria-hidden />
      </Button>
      <p className="min-w-0 flex-1 text-center font-heading text-lg font-bold" aria-live="polite">
        <span className="block truncate">{formatPeriodLabel(period)}</span>
        {range && (
          <span className="block truncate text-xs font-normal text-muted-foreground">{range}</span>
        )}
      </p>
      <Button
        variant="secondary"
        size="icon"
        className="shrink-0"
        aria-label="Bulan berikutnya"
        disabled={next > periodOfDate(today, cycleStartDay)}
        onClick={() => onChange(next)}
      >
        <ChevronRightIcon aria-hidden />
      </Button>
    </div>
  );
}
