"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ResponsiveSelect } from "@/components/layout/responsive-select";
import { todayInJakarta } from "@/lib/date";
import {
  DEFAULT_CYCLE_START_DAY,
  formatCycleRange,
  formatPeriodLabel,
  isPastOrCurrentCycle,
  periodMode,
  shiftPeriod,
  switchPeriodMode,
  type Period,
  type PeriodMode,
} from "@/lib/period";

const MODES: { value: PeriodMode; label: string }[] = [
  { value: "month", label: "Bulan" },
  { value: "year", label: "Tahun" },
];

type Props = {
  period: Period;
  onChange: (period: Period) => void;
  /** Days in the label; the range is spelled out when the cycle is not the calendar month. */
  cycleStartDay?: number;
  /** Which ranges the select offers; month and year by default. */
  modes?: readonly PeriodMode[];
};

export function PeriodStepper({
  period,
  onChange,
  cycleStartDay = DEFAULT_CYCLE_START_DAY,
  modes = ["month", "year"],
}: Props) {
  const today = todayInJakarta();
  const items = MODES.filter((m) => modes.includes(m.value));
  const mode = periodMode(period);
  // Nothing can be recorded after today, so stepping past the current cycle only shows an empty list.
  const next = shiftPeriod(period, 1);
  const canGoNext = isPastOrCurrentCycle(next, today, cycleStartDay);
  const range = formatCycleRange(period, cycleStartDay);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="surface flex min-w-0 flex-1 items-center justify-between gap-1 p-1.5">
        <Button
          variant="secondary"
          size="icon"
          className="shrink-0"
          aria-label="Periode sebelumnya"
          disabled={shiftPeriod(period, -1) === period}
          onClick={() => onChange(shiftPeriod(period, -1))}
        >
          <ChevronLeftIcon aria-hidden />
        </Button>
        <p
          className="min-w-0 flex-1 text-center font-heading text-base font-bold sm:text-lg"
          aria-live="polite"
        >
          <span className="block truncate">{formatPeriodLabel(period)}</span>
          {range && (
            <span className="block truncate text-xs font-normal text-muted-foreground">
              {range}
            </span>
          )}
        </p>
        <Button
          variant="secondary"
          size="icon"
          className="shrink-0"
          aria-label="Periode berikutnya"
          disabled={!canGoNext}
          onClick={() => onChange(next)}
        >
          <ChevronRightIcon aria-hidden />
        </Button>
      </div>

      <ResponsiveSelect
        items={items}
        value={mode}
        onValueChange={(value) =>
          value && onChange(switchPeriodMode(period, value as PeriodMode, today))
        }
        trigger={
          <SelectTrigger variant="raised" size="lg" className="w-40" aria-label="Rentang periode">
            <SelectValue />
          </SelectTrigger>
        }
      >
        {items.map((m) => (
          <SelectItem key={m.value} value={m.value}>
            {m.label}
          </SelectItem>
        ))}
      </ResponsiveSelect>
    </div>
  );
}
