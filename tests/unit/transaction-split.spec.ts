import { describe, expect, it } from "vitest";
import { transactionSplitFormSchema } from "@/lib/schemas/transaction";

describe("transactionSplitFormSchema", () => {
  const schema = transactionSplitFormSchema(25_000);

  it("accepts a positive integer below the source amount and a selected category", () => {
    expect(
      schema.safeParse({ amount: 8_000, categoryId: "ad7b54d3-4a87-43ae-86d8-5a49e9f66460" })
        .success,
    ).toBe(true);
  });

  it.each([0, -1, 25_000, 25_001, 1.5])("rejects split amount %s", (amount) => {
    const result = schema.safeParse({ amount, categoryId: "ad7b54d3-4a87-43ae-86d8-5a49e9f66460" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.path).toContain("amount");
  });

  it("requires a category id", () => {
    expect(schema.safeParse({ amount: 8_000, categoryId: "" }).success).toBe(false);
  });
});
