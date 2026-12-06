# Plan phase 42: Tanggal awal siklus

Index: [plan.md](plan.md) · Todo: [todo-42.md](todo-42.md) · Spec: [SPEC-period.md](../SPEC-period.md)

## Tujuan

Pemilik bisa mengatur tanggal awal siklus keuangan (1–31) di Settings. Dashboard, budget, daftar transaksi, total, ekspor, net worth, histori aset, dan kartu gajian memakai siklus itu sebagai "bulan". Default 1 tidak mengubah apa pun.

## Keputusan rancangan

- Satu kolom `users.cycle_start_day smallint not null default 1 check 1..31` (aditif, tanpa backfill).
- Semua aritmetika di `lib/period.ts`: `cycleStart`, `nextCycleStart`, `cycleMonthRange`, `cycleRange`, `periodOfDate`, `isPastOrCurrentCycle`, `formatCycleRange`. Tidak ada modul yang menghitung batas bulan sendiri.
- Client mengubah label siklus menjadi `from`/`to` sebelum memanggil `/api/transactions*`, jadi kontrak route transaksi tidak berubah. Route agregat (dashboard, budget usage, net worth, asset history, recurring) membaca `cycle_start_day` user lewat `lib/server/cycle.ts`.
- Bucket SQL memakai `date - (day-1) * interval '1 day'` supaya label `YYYY-MM` = siklus. Mode tahun dashboard memakai daftar `values (start, end)` yang dihitung di TS, bukan window function di JOIN.
- Period-to-date memakai offset hari dari awal siklus, dibatasi akhir siklus pembanding.
- ISSN `payday`: proyeksi berakhir di awal siklus berikutnya; status `no_payday` dihapus, `payday_due` tetap.
- Setelah `PATCH /api/me`, `invalidate("transactions")` ikut menyegarkan budgets, dashboard, recurring, net worth, dan valuasi.

## Dependency graph

```
T148 lib/period.ts cycle helpers + tests
  ├── T149 schema/migrasi + /api/me + Settings row
  ├── T150 transactions: parseFilters, hooks, stepper, ekspor
  ├── T151 query agregat: dashboard, budget, net worth, asset history
  └── T152 recurring forecast + kartu gajian + UI budget/dashboard
```

## Task list

### T148: Fungsi murni siklus
- [x] `tests/unit/cycle.spec.ts` (merah dulu), lalu `lib/period.ts`: `cycleStart`, `nextCycleStart`, `cycleMonthRange`, `cycleRange`, `periodOfDate`, `isPastOrCurrentCycle`, `formatCycleRange`, `parsePeriod({ fallback })`.
- [x] Tanpa celah/tumpang tindih untuk day 31 di Februari (2026 dan 2028).

### T149: Skema, migrasi, profil, Settings
- [x] `db/schema.ts` + migrasi additive `20261205001443_even_misty_knight`.
- [x] `profileSchema.cycleStartDay`, `Profile`, `profileColumns`, tes `/api/me`.
- [x] `components/settings/cycle-section.tsx` + baris di `finance-section.tsx`.

### T150: Transaksi
- [x] `parseFilters(params, today, cycleStartDay)`, `filtersToSearchParams(filters, cycleStartDay)`, `exportFilename`, `exportHref`.
- [x] `useCycleStartDay`, hooks `useTransactions`/`useTransactionTotals`, `ExportLink`, `TotalsStrip`, `TransactionList`, `TransactionsView`, `PeriodStepper` (+ sublabel rentang).

### T151: Query agregat
- [x] `lib/server/cycle.ts`, `dashboardRanges`/`dashboardPeriodFromParam` siklus, bucket harian & tahunan siklus.
- [x] `budgetUsage`, `currentPeriod()` budget, validasi `period` usage, `netWorthProgress`, `assetHistory`.

### T152: Recurring dan UI periode
- [x] `paydayForecast({ cycleStartDay })`, hapus `no_payday`, `recurringOverview`, route recurring.
- [x] `MonthStepper`, `BudgetView`, `DashboardView`, `DashboardBudgetSummary`, `NetWorthForm`, `budgetPeriodFromParam`, `emptyBudgetMessage`.

## Checkpoint

- [x] `pnpm lint` bersih, `pnpm typecheck` bersih.
- [x] Full `vitest run` hijau (1716+ tes; lihat temuan di bawah).

## Risiko dan mitigasi

| Risiko                                                          | Mitigasi                                                                                  |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Dua tempat menghitung batas bulan                                | Semua di `lib/period.ts`; server memakai `cycleStartDayOf` + `cycleRange`/`periodOfDate`   |
| Cache menampilkan siklus lama setelah perubahan                  | `invalidate("transactions")` menyegarkan semua resource periode                           |
| SQL bucket meleset dari `periodOfDate`                           | Dites lewat `tests/api/dashboard.spec.ts` (case siklus) dan `tests/unit/cycle.spec.ts`      |

## Temuan verifikasi

- Tes lama yang disesuaikan karena perilaku memang berubah: `dashboard-period.spec.ts` (perbandingan tahun 29 Feb kini offset hari, bukan tanggal kalender), `payday-forecast.spec.ts` / `recurring-overview.spec.ts` / `recurring.spec.ts` (payday = awal siklus, `no_payday` dihapus), `me.spec.ts` (respons menambah `cycleStartDay`).
- `parsePeriod` kini menerima `fallback` dan tidak menolak `all` saat `max` diberikan (bug laten yang muncul begitu `max` dipakai untuk transaksi).
- Belum dicek manual di browser (butuh login Google): baris Settings, sheet siklus, sublabel rentang di stepper, dan perubahan angka setelah mengganti tanggal awal.
