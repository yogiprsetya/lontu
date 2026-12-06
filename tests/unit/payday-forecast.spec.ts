import { describe, expect, it } from "vitest";
import { paydayForecast } from "@/lib/payday-forecast";
import type { SimpleRule, TransferRule } from "@/lib/schemas/recurring";

function rule(overrides: Partial<SimpleRule>): SimpleRule {
  return {
    id: overrides.name ?? "r",
    type: "expense",
    name: "r",
    amount: 100_000,
    accountId: "a",
    categoryId: "c",
    toAccountId: null,
    dayOfMonth: 1,
    nextDueDate: "2026-12-01",
    isPayday: false,
    archivedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

const today = "2026-11-13";
const salary = rule({
  name: "Gaji",
  type: "income",
  amount: 10_000_000,
  dayOfMonth: 25,
  nextDueDate: "2026-11-25",
  isPayday: true,
});
const netflix = rule({
  name: "Netflix",
  amount: 186_000,
  dayOfMonth: 5,
  nextDueDate: "2026-11-05",
});
const rent = rule({ name: "Sewa", amount: 2_500_000, dayOfMonth: 1, nextDueDate: "2026-12-01" });
const saving = rule({
  name: "Dana darurat",
  type: "saving",
  amount: 1_000_000,
  dayOfMonth: 20,
  nextDueDate: "2026-11-20",
});

describe("paydayForecast", () => {
  it("projects until the next cycle start (calendar month by default)", () => {
    expect(
      paydayForecast({ rules: [salary, netflix, rent, saving], spendable: 3_200_000, today }),
    ).toEqual({
      status: "ok",
      payday: "2026-12-01",
      daysLeft: 18,
      spendable: 3_200_000,
      committed: 1_186_000,
      free: 2_014_000,
      items: [
        { ruleId: "Netflix", dueDate: "2026-11-05", amount: 186_000 },
        { ruleId: "Dana darurat", dueDate: "2026-11-20", amount: 1_000_000 },
      ],
    });
  });

  it("projects until the owner's cycle start", () => {
    const result = paydayForecast({
      rules: [salary, netflix, rent, saving],
      spendable: 0,
      today,
      cycleStartDay: 25,
    });
    // 2026-11-13 is in the 2026-10-25..2026-11-24 cycle.
    expect(result).toMatchObject({ status: "ok", payday: "2026-11-25", daysLeft: 12 });
  });

  it("commits a recurring deposit like an expense", () => {
    const deposit: TransferRule = {
      ...rule({ name: "Dana darurat", amount: 500_000, nextDueDate: "2026-11-20" }),
      type: "transfer",
      categoryId: null,
      toAccountId: "gold",
    };
    expect(paydayForecast({ rules: [salary, deposit], spendable: 2_000_000, today })).toMatchObject(
      {
        committed: 500_000,
        free: 1_500_000,
      },
    );
  });

  it("projects a cycle without any payday rule", () => {
    // The cycle start is the payday boundary, so a rule is not required.
    expect(paydayForecast({ rules: [netflix], spendable: 0, today })).toMatchObject({
      status: "ok",
      payday: "2026-12-01",
    });
    const archived = { ...salary, archivedAt: "2026-11-01T00:00:00.000Z" };
    expect(paydayForecast({ rules: [archived, netflix], spendable: 0, today })).toMatchObject({
      status: "ok",
    });
  });

  it.each(["2026-11-13", "2026-11-10"])(
    "is payday_due when the payday is due on %s",
    (nextDueDate) => {
      expect(
        paydayForecast({ rules: [{ ...salary, nextDueDate }, netflix], spendable: 0, today }),
      ).toEqual({
        status: "payday_due",
        ruleId: "Gaji",
        dueDate: nextDueDate,
      });
    },
  );

  it("leaves out an occurrence that falls on the cycle start itself", () => {
    const onPayday = rule({ name: "Listrik", dayOfMonth: 1, nextDueDate: "2026-12-01" });
    const result = paydayForecast({ rules: [salary, onPayday], spendable: 0, today });
    expect(result.status === "ok" && result.items).toEqual([]);
  });

  it("counts every missed occurrence before payday", () => {
    const late = rule({ name: "Gym", amount: 300_000, dayOfMonth: 5, nextDueDate: "2026-08-05" });
    const result = paydayForecast({ rules: [salary, late], spendable: 0, today });
    expect(result.status === "ok" && result.items.map((i) => i.dueDate)).toEqual([
      "2026-08-05",
      "2026-09-05",
      "2026-10-05",
      "2026-11-05",
    ]);
    expect(result.status === "ok" && result.committed).toBe(1_200_000);
  });

  it("ignores income that is not the payday, and archived rules", () => {
    const bonus = rule({ name: "Bonus", type: "income", nextDueDate: "2026-11-15" });
    const gone = { ...netflix, archivedAt: "2026-11-01T00:00:00.000Z" };
    const result = paydayForecast({ rules: [salary, bonus, gone], spendable: 500, today });
    expect(result).toMatchObject({ status: "ok", committed: 0, free: 500, items: [] });
  });

  it("goes negative when commitments exceed the balance", () => {
    expect(paydayForecast({ rules: [salary, saving], spendable: 200_000, today })).toMatchObject({
      free: -800_000,
    });
  });

  it("orders items by date, then rule name", () => {
    const b = rule({ name: "b", dayOfMonth: 20, nextDueDate: "2026-11-20" });
    const a = rule({ name: "A", dayOfMonth: 20, nextDueDate: "2026-11-20" });
    const result = paydayForecast({ rules: [salary, b, a, netflix], spendable: 0, today });
    expect(result.status === "ok" && result.items.map((i) => i.ruleId)).toEqual([
      "Netflix",
      "A",
      "b",
    ]);
  });
});
