import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  cycleMonthRange,
  cycleRange,
  cycleStart,
  isPastOrCurrentCycle,
  periodOfDate,
  periodToRange,
} from "@/lib/period";

describe("cycleStart", () => {
  it.each([
    ["2026-12", 1, "2026-12-01"],
    ["2026-12", 25, "2026-12-25"],
    ["2026-02", 31, "2026-02-28"],
    ["2028-02", 31, "2028-02-29"],
    ["2026-04", 31, "2026-04-30"],
  ])("%s with day %i starts %s", (month, day, start) => {
    expect(cycleStart(month, day)).toBe(start);
  });
});

describe("cycleMonthRange", () => {
  it("runs from the start day to the day before the next cycle", () => {
    expect(cycleMonthRange("2026-12", 25)).toEqual({ from: "2026-12-25", to: "2027-01-24" });
    expect(cycleMonthRange("2026-01", 25)).toEqual({ from: "2026-01-25", to: "2026-02-24" });
  });

  it("matches the calendar month with day 1", () => {
    expect(cycleMonthRange("2026-10", 1)).toEqual(periodToRange("2026-10"));
  });

  it("leaves no gap or overlap for any day, short months included", () => {
    for (const day of [1, 15, 25, 28, 30, 31]) {
      for (let month = 1; month <= 11; month += 1) {
        const current = cycleMonthRange(`2026-${String(month).padStart(2, "0")}`, day);
        const next = cycleMonthRange(`2026-${String(month + 1).padStart(2, "0")}`, day);
        expect(addDays(current.to, 1)).toBe(next.from);
      }
    }
  });
});

describe("cycleRange", () => {
  it("covers twelve cycles for a year", () => {
    expect(cycleRange("2026", 25)).toEqual({ from: "2026-01-25", to: "2027-01-24" });
    expect(cycleRange("2026", 1)).toEqual(periodToRange("2026"));
  });

  it("has no bounds for all", () => {
    expect(cycleRange("all", 25)).toEqual({});
  });

  it("matches the calendar month with day 1", () => {
    expect(cycleRange("2026-03", 1)).toEqual(periodToRange("2026-03"));
  });
});

describe("periodOfDate", () => {
  it("labels a date by the cycle it falls in", () => {
    // Cycle day 25: "2026-11" is 25 Nov – 24 Dec, "2026-12" is 25 Dec – 24 Jan.
    expect(periodOfDate("2026-11-24", 25)).toBe("2026-10");
    expect(periodOfDate("2026-11-25", 25)).toBe("2026-11");
    expect(periodOfDate("2026-12-24", 25)).toBe("2026-11");
    expect(periodOfDate("2026-12-25", 25)).toBe("2026-12");
  });

  it("clamps to the last day of a short month", () => {
    expect(periodOfDate("2026-02-27", 31)).toBe("2026-01");
    expect(periodOfDate("2026-02-28", 31)).toBe("2026-02");
    expect(periodOfDate("2026-03-30", 31)).toBe("2026-02");
    expect(periodOfDate("2026-03-31", 31)).toBe("2026-03");
  });

  it("is the calendar month with day 1", () => {
    expect(periodOfDate("2026-10-01", 1)).toBe("2026-10");
    expect(periodOfDate("2026-10-31", 1)).toBe("2026-10");
  });
});

describe("isPastOrCurrentCycle", () => {
  const today = "2026-11-30";

  it("accepts the cycle in progress and earlier ones only", () => {
    expect(periodOfDate(today, 25)).toBe("2026-11");
    expect(isPastOrCurrentCycle("2026-11", today, 25)).toBe(true);
    expect(isPastOrCurrentCycle("2026-12", today, 25)).toBe(false);
    expect(isPastOrCurrentCycle("2026", today, 25)).toBe(true);
    expect(isPastOrCurrentCycle("2027", today, 25)).toBe(false);
  });

  it("rejects all and anything before 2000", () => {
    expect(isPastOrCurrentCycle("all", today, 25)).toBe(false);
    expect(isPastOrCurrentCycle("1999-12", today, 25)).toBe(false);
  });
});

describe("addMonths stays the cycle label arithmetic", () => {
  it("walks back a cycle", () => {
    expect(addMonths("2026-01", -1)).toBe("2025-12");
  });
});
