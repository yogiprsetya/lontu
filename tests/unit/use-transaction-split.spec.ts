import { describe, expect, it, vi } from "vitest";
import { splitTransaction } from "@/hooks/use-transactions";

vi.mock("@/lib/cache-invalidation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/cache-invalidation")>();
  return { ...actual, invalidate: vi.fn() };
});
vi.mock("@/lib/fetcher", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/fetcher")>();
  return { ...actual, sendJSON: vi.fn() };
});

const { invalidate } = await import("@/lib/cache-invalidation");
const { sendJSON } = await import("@/lib/fetcher");

describe("splitTransaction", () => {
  it("posts the split input and invalidates transaction resources", async () => {
    vi.mocked(sendJSON).mockResolvedValueOnce({ id: "new-row" } as never);

    await expect(
      splitTransaction("source-row", { amount: 8_000, categoryId: "category-id" }),
    ).resolves.toEqual({ id: "new-row" });

    expect(sendJSON).toHaveBeenCalledWith("/api/transactions/source-row/split", "POST", {
      amount: 8_000,
      categoryId: "category-id",
    });
    expect(invalidate).toHaveBeenCalledWith("transactions");
  });
});
