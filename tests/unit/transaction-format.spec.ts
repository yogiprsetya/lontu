import { describe, expect, it } from "vitest";
import {
  amountTone,
  formatDateHeading,
  formatDailyTotals,
  formatSignedAmount,
  groupByDate,
  titleOf,
} from "@/lib/transaction-format";

describe("formatDateHeading", () => {
  it("labels today and yesterday", () => {
    expect(formatDateHeading("2026-10-22", "2026-10-22")).toBe("Hari ini");
    expect(formatDateHeading("2026-10-21", "2026-10-22")).toBe("Kemarin");
  });

  it("finds yesterday across month and year boundaries", () => {
    expect(formatDateHeading("2026-09-30", "2026-10-01")).toBe("Kemarin");
    expect(formatDateHeading("2025-12-31", "2026-01-01")).toBe("Kemarin");
  });

  it("formats other dates without shifting a day", () => {
    expect(formatDateHeading("2026-10-01", "2026-10-22")).toBe("Kam, 1 Okt 2026");
    expect(formatDateHeading("2026-12-31", "2027-01-05")).toBe("Kam, 31 Des 2026");
  });
});

describe("formatSignedAmount", () => {
  it.each([
    ["income", 25_000, "+Rp25.000"],
    ["expense", 25_000, "-Rp25.000"],
    ["saving", 25_000, "-Rp25.000"],
    ["transfer", 25_000, "Rp25.000"],
    ["adjustment", 5_000, "+Rp5.000"],
    ["adjustment", -5_000, "-Rp5.000"],
  ] as const)("%s %i → %s", (type, amount, text) => {
    expect(formatSignedAmount(type, amount)).toBe(text);
  });
});

describe("formatDailyTotals", () => {
  it("formats income and expense totals with consistent signs, including zero", () => {
    expect(formatDailyTotals({ income: 25_000, expense: 8_500, saving: 0 })).toEqual({
      income: "+Rp25.000",
      expense: "-Rp8.500",
    });
    expect(formatDailyTotals({ income: 0, expense: 0, saving: 0 })).toEqual({
      income: "+Rp0",
      expense: "-Rp0",
    });
  });
});

describe("amountTone", () => {
  it.each([
    ["income", 1, "income"],
    ["expense", 1, "expense"],
    ["saving", 1, "budget"],
    ["transfer", 1, "transfer"],
    ["adjustment", 1, "income"],
    ["adjustment", -1, "expense"],
  ] as const)("%s %i → %s", (type, amount, tone) => {
    expect(amountTone(type, amount)).toBe(tone);
  });
});

describe("groupByDate", () => {
  it("groups consecutive items by date, keeping order", () => {
    const items = [
      { date: "b", n: 1 },
      { date: "b", n: 2 },
      { date: "a", n: 3 },
    ];
    expect(groupByDate(items)).toEqual([
      { date: "b", items: [items[0], items[1]] },
      { date: "a", items: [items[2]] },
    ]);
  });

  it("returns an empty list for no items", () => {
    expect(groupByDate([])).toEqual([]);
  });
});

describe("titleOf", () => {
  const accounts = new Map([
    ["a1", "BCA"],
    ["a2", "Dompet"],
  ]);
  const categories = new Map([["c1", "Makan"]]);

  it("names a transfer by its accounts", () => {
    expect(
      titleOf(
        { type: "transfer", accountId: "a1", toAccountId: "a2", categoryId: null },
        accounts,
        categories,
      ),
    ).toBe("BCA → Dompet");
  });

  it("names other types by category, with a fallback", () => {
    expect(
      titleOf(
        { type: "expense", accountId: "a1", toAccountId: null, categoryId: "c1" },
        accounts,
        categories,
      ),
    ).toBe("Makan");
    expect(
      titleOf(
        { type: "expense", accountId: "a1", toAccountId: null, categoryId: "c9" },
        accounts,
        categories,
      ),
    ).toBe("Tanpa kategori");
  });
});

describe("revaluation", () => {
  it.each([
    [700_000, "+Rp700.000", "income"],
    [-700_000, "-Rp700.000", "expense"],
  ] as const)("%i is signed %s with tone %s, like an adjustment", (amount, text, tone) => {
    expect(formatSignedAmount("revaluation", amount)).toBe(text);
    expect(amountTone("revaluation", amount)).toBe(tone);
  });
});

describe("titleOf a revaluation", () => {
  it("is Revaluasi", () => {
    expect(
      titleOf(
        { type: "revaluation", accountId: "a1", categoryId: null },
        new Map([["a1", "Emas"]]),
        new Map(),
      ),
    ).toBe("Revaluasi");
  });
});
