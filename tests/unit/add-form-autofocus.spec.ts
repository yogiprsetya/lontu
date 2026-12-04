import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

// On /add/[type] the amount is the only field the user came for, so the cursor starts there.
// Edit and recurring-occurrence forms share the same field sets but open in a modal, so they
// must not steal focus.
function source(path: string) {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

describe("add form amount autofocus", () => {
  it("forwards autoFocus to the underlying input", () => {
    const moneyInput = source("../../components/forms/money-input.tsx");
    expect(moneyInput).toContain("autoFocus?: boolean;");
    expect(moneyInput).toContain("autoFocus={autoFocus}");
  });

  it("focuses the amount only on the create transaction page", () => {
    const form = source("../../components/forms/transaction-form.tsx");
    expect(form).toContain(
      "<TransactionFields form={form} type={type} today={today} autoFocusAmount />",
    );
    expect(form.match(/^\s*<TransactionFields.*autoFocusAmount.*$/gm)).toHaveLength(1);
  });

  it("focuses the amount only on the create transfer page", () => {
    const form = source("../../components/forms/transfer-form.tsx");
    expect(form).toMatch(/<TransferFields[\s\S]*?autoFocusAmount[\s\S]*?\/>/);
    expect(form.match(/^\s*autoFocusAmount$/gm)).toHaveLength(1);
  });
});
