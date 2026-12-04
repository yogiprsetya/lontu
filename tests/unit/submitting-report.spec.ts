import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../..");

/**
 * A form that reports `isSubmitting` to a parent MUST use useReportSubmitting: it resets the
 * flag in the effect cleanup, which runs when `onDone()` unmounts the form. A bare useEffect
 * leaves the parent's `saving` stuck at `true`, and ManageAccounts passes that straight to
 * `dismissible={!saving}` — the mobile drawer then ignores swipe-down and backdrop taps and
 * cannot be closed. (Regression: "setelah berhasil update saldo, drawer kelola akun tidak
 * bisa ditutup, hanya di mobile".)
 */
function componentFiles(): string[] {
  return readdirSync(path.join(ROOT, "components"), { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".tsx"))
    .map((entry) => path.relative(ROOT, path.join(entry.parentPath, entry.name)))
    .filter((file) => !file.startsWith("components/ui/"));
}

const REPORT_IN_EFFECT = /useEffect\(\s*\([^)]*\)\s*=>\s*\{[\s\S]{0,300}?onSubmitting\(/;

describe("submitting reports", () => {
  it("scans the form components", () => {
    expect(componentFiles().length).toBeGreaterThan(10);
  });

  it.each(componentFiles())("%s resets the flag through useReportSubmitting", (file) => {
    const source = readFileSync(path.join(ROOT, file), "utf8");
    if (!source.includes("onSubmitting")) return;

    expect(
      REPORT_IN_EFFECT.test(source),
      `${file} calls onSubmitting from a bare useEffect. Use useReportSubmitting(isSubmitting, onSubmitting) from @/hooks/use-report-submitting so the parent's flag resets when the form unmounts.`,
    ).toBe(false);
  });
});
