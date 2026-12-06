import {
  addDays,
  cycleRange,
  DEFAULT_CYCLE_START_DAY,
  daysBetween,
  parsePeriod,
  periodOfDate,
  previousPeriod,
} from "@/lib/period";
import type { DashboardMode, DashboardPeriod, DateRange } from "@/lib/schemas/dashboard";

export function dashboardMode(period: DashboardPeriod): DashboardMode {
  return period.length === 4 ? "year" : "month";
}

/** `?period=` from the page URL; anything the API would reject falls back to the current cycle. */
export function dashboardPeriodFromParam(
  value: string | null,
  today: string,
  cycleStartDay = DEFAULT_CYCLE_START_DAY,
): DashboardPeriod {
  const current = periodOfDate(today, cycleStartDay);
  return parsePeriod(value, { modes: ["month", "year"], today, max: current, fallback: current });
}

function fullRange(period: DashboardPeriod, cycleStartDay: number): DateRange {
  const { from, to } = cycleRange(period, cycleStartDay);
  return { from: from!, to: to! };
}

/**
 * The period and the one before it, period-to-date: while `period` contains `today`, both stop
 * at the same offset from their cycle's first day, so a partial cycle is compared to a partial one.
 */
export function dashboardRanges(
  period: DashboardPeriod,
  today: string,
  cycleStartDay = DEFAULT_CYCLE_START_DAY,
) {
  const range = fullRange(period, cycleStartDay);
  const prev = previousPeriod(period);
  const previous = { period: prev, range: fullRange(prev, cycleStartDay) };
  if (today < range.from || today > range.to) return { range, previous };

  const offset = Math.max(0, daysBetween(range.from, today));
  // Same number of elapsed days, capped at the previous cycle's own last day.
  const previousTo = addDays(previous.range.from, offset);
  return {
    range: { from: range.from, to: today },
    previous: {
      period: prev,
      range: {
        from: previous.range.from,
        to: previousTo > previous.range.to ? previous.range.to : previousTo,
      },
    },
  };
}
