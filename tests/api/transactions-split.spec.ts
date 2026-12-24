import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { accounts, categories, transactions } from "@/db/schema";
import { todayInJakarta } from "@/lib/date";
import { createTestUsers } from "../setup/db";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));

const { auth } = await import("@/lib/auth");
const route = await import("@/app/api/transactions/[id]/split/route");
const mockedAuth = vi.mocked(auth as unknown as () => Promise<unknown>);

function signInAs(userId: string | null) {
  mockedAuth.mockResolvedValue(userId ? { user: { id: userId } } : null);
}

function split(id: string, body: unknown) {
  return route.POST(
    new Request(`http://localhost/api/transactions/${id}/split`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  );
}

let userA: string;
let userB: string;
let cleanup: () => PromiseLike<unknown>;
let accountId: string;
let sourceCategoryId: string;
let otherCategoryId: string;
let foreignCategoryId: string;
let archivedCategoryId: string;

beforeAll(async () => {
  const created = await createTestUsers(2);
  [userA, userB] = created.ids;
  cleanup = created.cleanup;
  const [account] = await db
    .insert(accounts)
    .values({ userId: userA, name: `split ${randomUUID()}`, type: "transaction" })
    .returning({ id: accounts.id });
  accountId = account.id;
  const rows = await db
    .insert(categories)
    .values([
      { userId: userA, name: `source ${randomUUID()}`, kind: "spending", spendingType: "needs" },
      { userId: userA, name: `target ${randomUUID()}`, kind: "spending", spendingType: "wants" },
      {
        userId: userA,
        name: `archived ${randomUUID()}`,
        kind: "spending",
        spendingType: "needs",
        archivedAt: new Date(),
      },
      { userId: userB, name: `foreign ${randomUUID()}`, kind: "spending", spendingType: "needs" },
    ])
    .returning({ id: categories.id, userId: categories.userId, archivedAt: categories.archivedAt });
  sourceCategoryId = rows.find((row) => row.userId === userA && !row.archivedAt)!.id;
  otherCategoryId = rows.find(
    (row) => row.id !== sourceCategoryId && row.userId === userA && !row.archivedAt,
  )!.id;
  archivedCategoryId = rows.find((row) => row.archivedAt)!.id;
  foreignCategoryId = rows.find((row) => row.userId === userB)!.id;
});

afterAll(async () => cleanup());

async function seed(userId = userA, type = "expense", amount = 25_000) {
  const [row] = await db
    .insert(transactions)
    .values({
      userId,
      type,
      amount,
      date: todayInJakarta(),
      accountId,
      categoryId: sourceCategoryId,
      description: "Belanja bersama",
    })
    .returning();
  return row;
}

async function currentAmount(id: string) {
  const [row] = await db
    .select({ amount: transactions.amount })
    .from(transactions)
    .where(eq(transactions.id, id));
  return row?.amount;
}

describe("POST /api/transactions/[id]/split", () => {
  it("reduces the source and creates an expense inheriting its fields", async () => {
    signInAs(userA);
    const source = await seed();
    const response = await split(source.id, { amount: 8_000, categoryId: otherCategoryId });
    expect(response.status).toBe(201);
    const created = await response.json();
    expect(created).toMatchObject({
      type: "expense",
      amount: 8_000,
      accountId,
      date: source.date,
      description: source.description,
      categoryId: otherCategoryId,
      deletedAt: null,
    });
    expect(await currentAmount(source.id)).toBe(17_000);
    expect((await currentAmount(source.id))! + (await currentAmount(created.id))!).toBe(25_000);
  });

  it.each([0, -1, 25_000, 25_001, 1.5])(
    "rejects invalid amount %s without modifying source",
    async (amount) => {
      signInAs(userA);
      const source = await seed();
      const response = await split(source.id, { amount, categoryId: sourceCategoryId });
      expect(response.status).toBe(400);
      expect(await currentAmount(source.id)).toBe(25_000);
    },
  );

  it("rejects another user's source and invalid categories without partial writes", async () => {
    signInAs(userA);
    const source = await seed(userB);
    expect((await split(source.id, { amount: 5_000, categoryId: sourceCategoryId })).status).toBe(
      404,
    );

    const own = await seed();
    expect((await split(own.id, { amount: 5_000, categoryId: foreignCategoryId })).status).toBe(
      400,
    );
    expect(await currentAmount(own.id)).toBe(25_000);
    expect((await split(own.id, { amount: 5_000, categoryId: archivedCategoryId })).status).toBe(
      400,
    );
    expect(await currentAmount(own.id)).toBe(25_000);
  });

  it("serializes concurrent splits so the source cannot be overdrawn", async () => {
    signInAs(userA);
    const source = await seed();
    const responses = await Promise.all([
      split(source.id, { amount: 20_000, categoryId: otherCategoryId }),
      split(source.id, { amount: 20_000, categoryId: otherCategoryId }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 400]);
    const created = await Promise.all(responses.map((response) => response.json()));
    const newRow = created.find((body) => body.id !== source.id);
    expect(await currentAmount(source.id)).toBe(5_000);
    expect((await currentAmount(source.id))! + (await currentAmount(newRow.id))!).toBe(25_000);
  });

  it("rolls back the source update when inserting the split transaction fails", async () => {
    signInAs(userA);
    const source = await seed();
    const rowCountBefore = await db.$count(transactions, eq(transactions.userId, userA));
    await db.execute(sql`
      create function lontu.reject_test_split_insert() returns trigger
      language plpgsql as $$
      begin
        raise exception 'forced split insert failure';
      end;
      $$
    `);
    await db.execute(sql`
      create trigger reject_test_split_insert
      before insert on lontu.transactions
      for each row execute function lontu.reject_test_split_insert()
    `);

    try {
      const response = await split(source.id, {
        amount: 8_000,
        categoryId: otherCategoryId,
      });

      expect(response.status).toBe(500);
      expect(await currentAmount(source.id)).toBe(25_000);
      expect(await db.$count(transactions, eq(transactions.userId, userA))).toBe(rowCountBefore);
    } finally {
      await db.execute(sql`drop trigger reject_test_split_insert on lontu.transactions`);
      await db.execute(sql`drop function lontu.reject_test_split_insert()`);
    }
  });

  it("rejects non-expense transactions", async () => {
    signInAs(userA);
    const source = await seed(userA, "income");
    expect((await split(source.id, { amount: 5_000, categoryId: sourceCategoryId })).status).toBe(
      409,
    );
    expect(await currentAmount(source.id)).toBe(25_000);
  });
});
