import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  pgSchema,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

// One Supabase project hosts several personal apps, one Postgres schema each.
export const lontu = pgSchema("lontu");

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const userId = () =>
  text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });
const money = (name: string) => bigint(name, { mode: "number" });

export const users = lontu.table.withRLS(
  "users",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull().unique(),
    displayName: text("display_name"),
    image: text("image"),
    phone: text("phone"),
    location: text("location"),
    currency: text("currency").notNull().default("IDR"),
    cycleStartDay: smallint("cycle_start_day").notNull().default(1),
    createdAt: createdAt(),
  },
  (t) => [check("users_cycle_start_day_check", sql`${t.cycleStartDay} between 1 and 31`)],
);

export const accounts = lontu.table.withRLS(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    name: text("name").notNull(),
    type: text("type").notNull(),
    subtype: text("subtype"),
    initialBalance: money("initial_balance").notNull().default(0),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    check("accounts_type_check", sql`${t.type} in ('transaction', 'asset')`),
    uniqueIndex("accounts_user_name_unique").on(t.userId, sql`lower(${t.name})`),
  ],
);

export const categories = lontu.table.withRLS(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    name: text("name").notNull(),
    kind: text("kind").notNull(),
    spendingType: text("spending_type"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    check("categories_kind_check", sql`${t.kind} in ('income', 'saving', 'spending')`),
    check(
      "categories_spending_type_check",
      sql`(${t.spendingType} is null or ${t.spendingType} in ('needs', 'wants')) and (${t.kind} = 'spending') = (${t.spendingType} is not null)`,
    ),
    uniqueIndex("categories_user_kind_name_unique").on(t.userId, t.kind, sql`lower(${t.name})`),
  ],
);

export const transactions = lontu.table.withRLS(
  "transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    type: text("type").notNull(),
    amount: money("amount").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id),
    toAccountId: uuid("to_account_id").references(() => accounts.id),
    categoryId: uuid("category_id").references(() => categories.id),
    description: text("description"),
    receiptUrl: text("receipt_url"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "transactions_type_check",
      sql`${t.type} in ('income', 'expense', 'saving', 'transfer', 'adjustment', 'revaluation')`,
    ),
    check(
      "transactions_amount_check",
      sql`case when ${t.type} in ('adjustment', 'revaluation') then ${t.amount} <> 0 else ${t.amount} > 0 end`,
    ),
    check(
      "transactions_transfer_target_check",
      sql`(${t.type} = 'transfer') = (${t.toAccountId} is not null)`,
    ),
    check(
      "transactions_category_check",
      sql`(${t.type} in ('transfer', 'adjustment', 'revaluation')) = (${t.categoryId} is null)`,
    ),
    check("transactions_distinct_accounts_check", sql`${t.toAccountId} <> ${t.accountId}`),
    index("transactions_user_date_idx").on(t.userId, t.date.desc(), t.id.desc()),
    index("transactions_user_account_idx").on(t.userId, t.accountId),
    index("transactions_user_to_account_idx").on(t.userId, t.toAccountId),
    index("transactions_user_category_date_idx").on(t.userId, t.categoryId, t.date),
    index("transactions_user_account_type_idx").on(t.userId, t.accountId, t.type, t.date),
  ],
);

// One row = one version of a named budget, in effect from (year, month) until a later version.
// category_ids has no FK: ownership and kind are checked on write, and categories are never hard-deleted.
export const budgets = lontu.table.withRLS(
  "budgets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    budgetId: uuid("budget_id").notNull(),
    name: text("name").notNull(),
    spendingType: text("spending_type").notNull(),
    year: integer("year").notNull(),
    month: integer("month").notNull(),
    amount: money("amount").notNull(),
    categoryIds: uuid("category_ids").array().notNull(),
    createdAt: createdAt(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (t) => [
    check("budgets_spending_type_check", sql`${t.spendingType} in ('needs', 'wants')`),
    check("budgets_month_check", sql`${t.month} between 1 and 12`),
    check("budgets_amount_check", sql`${t.amount} >= 0`),
    check("budgets_category_ids_check", sql`cardinality(${t.categoryIds}) >= 1`),
    uniqueIndex("budgets_user_budget_period_unique").on(t.userId, t.budgetId, t.year, t.month),
  ],
);

export const recurringRules = lontu.table.withRLS(
  "recurring_rules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    type: text("type").notNull(),
    name: text("name").notNull(),
    amount: money("amount").notNull(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id),
    toAccountId: uuid("to_account_id").references(() => accounts.id),
    categoryId: uuid("category_id").references(() => categories.id),
    dayOfMonth: smallint("day_of_month").notNull(),
    nextDueDate: date("next_due_date", { mode: "string" }).notNull(),
    isPayday: boolean("is_payday").notNull().default(false),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      "recurring_rules_type_check",
      sql`${t.type} in ('income', 'expense', 'saving', 'transfer')`,
    ),
    check(
      "recurring_rules_transfer_check",
      sql`(${t.type} = 'transfer') = (${t.toAccountId} is not null)`,
    ),
    check(
      "recurring_rules_category_check",
      sql`(${t.type} = 'transfer') = (${t.categoryId} is null)`,
    ),
    check("recurring_rules_distinct_accounts_check", sql`${t.toAccountId} <> ${t.accountId}`),
    check("recurring_rules_amount_check", sql`${t.amount} > 0`),
    check("recurring_rules_day_check", sql`${t.dayOfMonth} between 1 and 31`),
    check("recurring_rules_payday_check", sql`not ${t.isPayday} or ${t.type} = 'income'`),
    uniqueIndex("recurring_rules_one_payday")
      .on(t.userId)
      .where(sql`${t.isPayday} and ${t.archivedAt} is null`),
    index("recurring_rules_user_idx").on(t.userId, t.nextDueDate),
  ],
);

// account_ids has no FK, same as budgets.category_ids: ownership and the one-net-worth rule are checked on write.
export const netWorths = lontu.table.withRLS(
  "net_worth",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    name: text("name").notNull(),
    targetAmount: money("target_amount").notNull(),
    targetYear: integer("target_year"),
    targetMonth: integer("target_month"),
    accountIds: uuid("account_ids").array().notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("net_worth_amount_check", sql`${t.targetAmount} between 1 and 1000000000000`),
    check(
      "net_worth_target_check",
      sql`(${t.targetYear} is null) = (${t.targetMonth} is null) and (${t.targetMonth} is null or ${t.targetMonth} between 1 and 12)`,
    ),
    check("net_worth_account_ids_check", sql`cardinality(${t.accountIds}) between 1 and 20`),
    index("net_worth_user_idx").on(t.userId),
  ],
);

export const accountBalances = lontu
  .view("account_balances", {
    accountId: uuid("account_id").notNull(),
    userId: text("user_id").notNull(),
    balance: money("balance").notNull(),
  })
  .with({ securityInvoker: true }).as(sql`
    select a.id as account_id, a.user_id,
      a.initial_balance + coalesce(sum(case
        when t.type in ('income', 'adjustment', 'revaluation') then t.amount
        when t.type in ('expense', 'saving')                   then -t.amount
        when t.type = 'transfer' and t.account_id = a.id       then -t.amount
        when t.type = 'transfer' and t.to_account_id = a.id    then t.amount
      end), 0)::bigint as balance
    from ${accounts} a
    left join ${transactions} t
      on t.deleted_at is null and (t.account_id = a.id or t.to_account_id = a.id)
    group by a.id
  `);
