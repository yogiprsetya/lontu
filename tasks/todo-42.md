# Todo phase 42: Tanggal awal siklus

Plan: [plan-42.md](plan-42.md) · Spec: [SPEC-period.md](../SPEC-period.md)

Gerbang setiap task: `pnpm lint && pnpm typecheck && pnpm test`, satu commit conventional. Task UI juga `pnpm build` dan cek manual 360×800 + 1024.

---

### T148: Fungsi murni siklus

**Description:** Tulis tes merah untuk `lib/period.ts` lalu implementasikan `cycleStart`, `nextCycleStart`, `cycleMonthRange`, `cycleRange`, `periodOfDate`, `isPastOrCurrentCycle`, `formatCycleRange`, dan `parsePeriod({ fallback })`.

**Acceptance criteria:**

- [x] `cycle_start_day = 1` identik dengan `periodToRange` (regresi nol).
- [x] Day 31 di Februari 2026 = 28, Februari 2028 = 29; tidak ada celah/tumpang tindih.
- [x] `periodOfDate` memberi label siklus yang memuat tanggal.

**Files:** `lib/period.ts`, `tests/unit/cycle.spec.ts`

**Scope:** M

---

### T149: Skema, migrasi, profil, Settings

**Description:** Tambah kolom `users.cycle_start_day`, migrasi additive, field `cycleStartDay` di `profileSchema`/`Profile`/`profileColumns`, dan baris Settings dengan sheet pilihan tanggal 1–31 beserta pratinjau rentang siklus.

**Acceptance criteria:**

- [x] Migrasi hanya menambah kolom + check.
- [x] `PATCH /api/me { cycleStartDay }` menyimpan; 0/32/1.5 → 400 `fields.cycleStartDay`.
- [x] Tes isolasi user (B tetap 1 setelah A diubah).

**Files:** `db/schema.ts`, `drizzle/**`, `lib/schemas/profile.ts`, `app/api/me/route.ts`, `components/settings/cycle-section.tsx`, `components/settings/finance-section.tsx`, `hooks/use-profile.ts`, `tests/api/me.spec.ts`

**Scope:** M

---

### T150: Transaksi

**Description:** Ubah label periode menjadi rentang siklus di client dan teruskan `cycleStartDay` lewat hook, ekspor, stepper, dan total.

**Acceptance criteria:**

- [x] `filtersToSearchParams({ period: "2026-12" }, 25)` → `from=2026-12-25&to=2027-01-24`.
- [x] `all` tidak dibatasi `max`.
- [x] Stepper menampilkan sublabel rentang hanya saat siklus ≠ 1.

**Files:** `lib/transaction-filters.ts`, `hooks/use-transactions.ts`, `components/transactions/*`, `tests/unit/transaction-filters.spec.ts`

**Scope:** M

---

### T151: Query agregat

**Description:** Route agregat membaca `cycleStartDayOf(userId)`; dashboard memakai offset hari untuk period-to-date dan bucket siklus; budget usage dan `currentPeriod()` memakai siklus; net worth dan asset history memakai label siklus.

**Acceptance criteria:**

- [x] `dashboardSummary(..., 25)` memberi rentang 25→24 dan bucket tahun per awal siklus.
- [x] `budgetUsage` memakai `cycleMonthRange`.
- [x] `GET /api/budgets/usage` menolak periode setelah siklus berjalan.

**Files:** `lib/server/cycle.ts`, `lib/dashboard-period.ts`, `lib/server/queries/{dashboard-summary,budget-usage,net-worth-progress,asset-history}.ts`, `lib/server/budgets.ts`, `app/api/{dashboard,budgets/usage,net-worth,valuations/history}/route.ts`, `tests/api/dashboard.spec.ts`

**Scope:** L

---

### T152: Recurring dan UI periode

**Description:** Proyeksi gajian berakhir di awal siklus berikutnya; `no_payday` dihapus; UI dashboard/budget/net worth memakai siklus.

**Acceptance criteria:**

- [x] Kartu gajian punya proyeksi walau tanpa aturan gajian; `payday_due` tetap saat aturan jatuh tempo.
- [x] `MonthStepper` menonaktifkan langkah melewati siklus berjalan.
- [x] `NetWorthForm` memakai `periodOfDate` untuk minimum bulan target.

**Files:** `lib/payday-forecast.ts`, `lib/schemas/recurring.ts`, `lib/server/queries/recurring-overview.ts`, `app/api/recurring/route.ts`, `components/recurring/payday-card.tsx`, `components/budgets/*`, `components/dashboard/*`, `components/forms/net-worth-form.tsx`, `lib/budget-format.ts`

**Scope:** L
