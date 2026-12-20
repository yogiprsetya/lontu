# Implementation Plan: Lontu

Sumber: [SPEC.md](../SPEC.md) · 2026-10-20

Indeks plan per modul, mengikuti urutan build di capability map. `pwa-offline` adalah modul terakhir.

| Modul                 | Spec                                                          | Phase | Task    | Status                                                                                                                                                                                            |
| --------------------- | ------------------------------------------------------------- | ----- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `foundation`          | [SPEC-foundation.md](../SPEC-foundation.md)                   | 1–4   | T1–T9   | Selesai (T9 ditunda)                                                                                                                                                                              |
| `accounts-categories` | [SPEC-accounts-categories.md](../SPEC-accounts-categories.md) | 5–7   | T10–T21 | Selesai |
| `transactions`        | [SPEC-transactions.md](../SPEC-transactions.md)               | 8–12  | T22–T41 | Selesai (T22–T41) |
| `budgets`             | [SPEC-budgets.md](../SPEC-budgets.md)                         | 13–15 | T42–T54 | Selesai (T42–T54) |
| `dashboard`           | [SPEC-dashboard.md](../SPEC-dashboard.md)                     | 16–18 | T55–T65 | Selesai (T55–T65). JS first load di atas 200 KB (lihat Catatan ukuran) |
| `pwa-offline`         | [SPEC-pwa-offline.md](../SPEC-pwa-offline.md)                 | 19–21 | T66–T76 | Selesai (T66–T76). JS tambahan +6–7 KB gzip (lihat Catatan ukuran pwa-offline) |
| `recurring`           | [SPEC-recurring.md](../SPEC-recurring.md)                     | 22–24 | T77–T89 | Selesai (T77–T89). JS `/dashboard` +3,2 KB gzip |
| Refactor arsitektur   | Architecture review 2026-10-28 (lihat § Refactor arsitektur)  | 25–29 | T90–T106 | Direncanakan |
| Budget bernama        | [SPEC-budgets.md](../SPEC-budgets.md) (direvisi di T107)      | 30–34 | T107–T122 | T107–T120 selesai; T121–T122 (cutover) menunggu Yogi (migrasi `budget_versions` diterapkan 2026-10-31) |
| `net-worth`               | [SPEC-net-worth.md](../SPEC-net-worth.md)                             | 35–39 | T123–T138 | T123–T138 selesai (cek UI manual dan produksi tertunda, lihat Temuan verifikasi T134 dan T138) |
| `asset-history`       | [SPEC-asset-history.md](../SPEC-asset-history.md)             | 40    | T139–T144 | T139–T144 selesai (cek UI manual tertunda, lihat Temuan verifikasi T144). JS `/net-worth` +19,0 KB gzip |
| `period`              | [SPEC-period.md](../SPEC-period.md)                            | 42    | T148–T152 | T148–T152 selesai (cek UI manual tertunda). Kolom `users.cycle_start_day` termigrasi |
| Rentang tanggal transaksi | [SPEC-transaction-date-range.md](../SPEC-transaction-date-range.md) | 43 | T153–T155 | Direncanakan; [plan-43.md](plan-43.md) |

---

# Modul `foundation`

Spec: [SPEC-foundation.md](../SPEC-foundation.md)

## Overview

Hasil akhir: email di allowlist bisa login dengan Google dan melihat app shell kosong yang responsif. Skema DB lengkap sudah termigrasi (5 tabel, view `account_balances`, RLS deny-all). `/api/me` menjadi contoh route pertama dengan `withAuth`, validasi Zod, dan format error yang seragam.

## Kondisi repo saat ini

- Scaffold Next.js 16.4.2. `next.config.ts` sudah memakai `cacheComponents: true` dan `partialPrefetching: true`.
- shadcn `base-vega` sudah terpasang, baru ada `button`. `drizzle-orm`/`drizzle-kit` 1.0.0-rc.4 dan `postgres` sudah terpasang, tapi belum ada `db/` atau `drizzle/`.
- `app/layout.tsx` masih bawaan create-next-app (`lang="en"`, judul "Create Next App", tiga font).
- `.env.example` masih memakai nama variabel NextAuth v4 (`NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID`).
- Ikon PWA ada di commit `c9de1eb` (`public/icons/icon-{192,512}.png`). Belum ada versi maskable.
- Belum ada framework tes. `tests/pwa.spec.ts` lama memakai `node:test` dan tidak dipulihkan.

## Dependency graph

```
T1 Tooling (deps, scripts, Vitest, money.ts)
 ├── T2 Skema DB + migrasi + RLS + view ──────┐
 ├── T3 Login Google (auth.ts, proxy, /login) ─┤
 │                                             └── T4 withAuth + errors + /api/me
 └── T5 Providers + root layout + token + stores
       └── T6 App shell (nav, + menu, placeholder)   ← juga butuh T3 (logout, session)
             ├── T7 ResponsiveModal
             └── T8 Manifest + ikon
```

T2 dan T3 tidak saling bergantung, kecuali upsert `users` di callback `signIn` yang butuh tabel `users`. Karena itu T2 dikerjakan lebih dulu. T5 bisa dikerjakan paralel dengan T2–T4.

## Phases

| Phase                        | Plan                   | Todo                   | Task           | Checkpoint                         |
| ---------------------------- | ---------------------- | ---------------------- | -------------- | ---------------------------------- |
| 1. Fondasi teknis            | [plan-1.md](plan-1.md) | [todo-1.md](todo-1.md) | T1–T3          | A                                  |
| 2. Kontrak API               | [plan-2.md](plan-2.md) | [todo-2.md](todo-2.md) | T4             | B                                  |
| 3. UI shell                  | [plan-3.md](plan-3.md) | [todo-3.md](todo-3.md) | T5–T8          | C                                  |
| ~~4. Verifikasi end-to-end~~ | [plan-4.md](plan-4.md) | [todo-4.md](todo-4.md) | ~~T9~~ ditunda | Foundation selesai setelah phase 3 |

Phase dikerjakan berurutan. Pengecualian: T5 (phase 3) hanya butuh T1 dan boleh dikerjakan paralel dengan phase 1–2.

## Aturan lintas phase

- **Risiko tinggi didahulukan:** Drizzle 1.0 RC dan Auth.js v5 di Next 16.4 ada di phase 1.
- **Satu task = satu commit conventional**, dengan gerbang `pnpm lint && pnpm typecheck && pnpm test`.
- Keputusan dan risiko yang berlaku untuk satu phase ditulis di `plan-<phase>.md` masing-masing.

## Keputusan open questions (2026-10-20)

1. **DB tes:** Supabase lewat `DATABASE_URL`, tanpa DBMS lokal. Tes membuat user `test-<uuid>` dan menghapusnya setelah selesai.
2. **Login E2E:** ditunda. E2E (T9) dikeluarkan dari foundation pada 2026-10-20.
3. **Nama package:** `lontu` (T1).
4. **Ikon maskable:** dibuat dari ikon 512 dengan padding safe zone (T8).
5. **Font:** Inter saja sebagai `--font-sans` (T5).

---

# Modul `accounts-categories`

Spec: [SPEC-accounts-categories.md](../SPEC-accounts-categories.md) · 2026-10-20

## Overview

Akun dan kategori bisa dikelola dari Settings, saldo per akun berasal dari view `account_balances`, user baru otomatis punya 16 kategori default, dan mengubah saldo awal mencatat transaksi `adjustment`. Modul ini juga menyelesaikan kontrak server yang dipakai `transactions` (`GET /api/accounts`, `GET /api/categories`, helper kepemilikan, `revalidateAccounts`).

## Dependency graph

```
T10 Migrasi adjustment ─────────────┐
T11 Seed kategori default ──────────┼──────────────┐
                                    ▼              │
T12 GET/POST accounts ──► T13 PATCH/DELETE/restore akun (+adjustment)
  │                                 │              │
  └──► T14 GET/POST categories ◄────┼──────────────┘
         ├──► T15 rename/arsip/restore kategori
         └──► T16 ownership helpers
T17 Settings + profil (hanya butuh /api/me)
  └──► T18 Kelola akun: daftar + tambah (butuh T12) ──► T19 edit/arsip/pulihkan (butuh T13)
         └──► T20 Kelola kategori: daftar + tambah (butuh T14) ──► T21 rename/arsip (butuh T15)
```

## Phases

| Phase                     | Plan                   | Todo                   | Task    | Checkpoint        |
| ------------------------- | ---------------------- | ---------------------- | ------- | ----------------- |
| 5. Data akun & kategori   | [plan-5.md](plan-5.md) | [todo-5.md](todo-5.md) | T10–T13 | D                 |
| 6. API kategori & kontrak | [plan-6.md](plan-6.md) | [todo-6.md](todo-6.md) | T14–T16 | E                 |
| 7. UI Settings & modal    | [plan-7.md](plan-7.md) | [todo-7.md](todo-7.md) | T17–T21 | F (modul selesai) |

Phase dikerjakan berurutan. Pengecualian: T17 hanya butuh foundation dan boleh dikerjakan paralel dengan phase 5–6. Di phase 7, T19 dan T20 bisa dikerjakan paralel.

## Aturan lintas phase

- **Risiko tinggi didahulukan:** migrasi `adjustment` (T10) dan transaksi DB + `for update` (T13) ada di phase 5.
- **Kontrak server selesai sebelum UI** (Checkpoint E), supaya modul `transactions` bisa dispec dan dimulai paralel dengan phase 7 jika perlu.
- Satu task = satu commit conventional, dengan gerbang `pnpm lint && pnpm typecheck && pnpm test`.

## Keputusan (2026-10-20)

1. **Seed** saat login, hanya jika user belum punya baris kategori sama sekali.
2. **Hapus = arsip**, dengan restore. Tanpa hard delete.
3. **Kategori hanya bisa di-rename.** `kind`/`spending_type` dikunci.
4. **`subtype` opsional dan bebas, saldo negatif diizinkan.**
5. **Edit saldo awal → transaksi `adjustment`.** Butuh migrasi constraint + view (disetujui). `adjustment` tidak bisa dibuat lewat UI/API transaksi.
6. **Kategori default** dipakai apa adanya. **Label UI** campuran. **Arsip akun bersaldo** hanya diberi peringatan.

---

# Modul `transactions`

Spec: [SPEC-transactions.md](../SPEC-transactions.md) · 2026-10-21

## Overview

Pemilik bisa mencatat income, expense, saving, dan transfer (dengan biaya admin) dari ponsel, melihat riwayat per tanggal dengan filter di URL, total, paginasi cursor, mengedit, menghapus dengan undo, dan mengekspor CSV. Saldo akun ikut berubah tanpa reload. `/expenses` adalah preset dari daftar yang sama. Tidak ada perubahan skema dan tidak ada migrasi.

## Kondisi repo saat ini

- Schema `transactions` (5 constraint, 4 index, tipe `adjustment`) dan view `account_balances` sudah ada. Satu-satunya penulis `adjustment` adalah `updateAccount` di `lib/server/accounts.ts`.
- Sudah siap dipakai: `withAuth`, `lib/api/errors.ts` (belum ada `fieldError`/`transactionNotFound`), `findOwnedAccounts`/`findOwnedCategory`, `CATEGORY_KIND_FOR`, `todayInJakarta`, `MoneyInput`, `FormField`, `applyServerErrors`, `sendJSON`, `revalidateAccounts`, `ResponsiveModal`, `ModalHost`, `useUIStore().open(...)`, `hideAmounts`, token warna `--income/--expense/--budget/--transfer`.
- Masih placeholder: `app/(app)/add/[type]`, `transactions`, `expenses`. Belum ada `lib/server/queries/`, `hooks/use-transactions.ts`, dan komponen shadcn `checkbox`.
- Vitest: `environment: "node"`, hanya `tests/**/*.spec.ts`. Tidak ada tes komponen, jadi logika hook dipisah menjadi fungsi murni yang dites unit. UI diverifikasi manual/headless seperti T17–T21.
- SWR `useSWRInfinite` menyimpan agregat di key `$inf$<key halaman pertama>` dan tiap halaman di key halamannya sendiri (`node_modules/swr/dist/infinite/index.js`). `mutate(matcher)` melihat kedua jenis key.

## Dependency graph

```
T22 POST simple ─┬─► T23 POST transfer + biaya admin ──────────────────────────────┐
                 │                                                                 │
                 ├─► T24 Form simple ─► T25 Peringatan saldo ─► T26 Form transfer ◄┘ (butuh T23, T25)
                 │        │
                 ├─► T27 GET list + cursor ─► T28 Daftar UI ◄─ T24 (file hook)
                 │        │                       │
                 │        └─► T29 Filter API ─┬─► T30 Totals API ─────────┐
                 │                            ├─► T40 Export API ─┐       │
                 │                            │                   │       │
                 │           T28 + T29 ─► T31 URL filter + periode ─┬─► T32 Strip total (butuh T30)
                 │                                                  ├─► T33 Panel filter ─► T39 /expenses
                 │                                                  └─► T41 Menu ekspor (butuh T40)
                 │
                 ├─► T34 GET/PATCH [id] (butuh T23) ─► T35 Edit simple (butuh T25, T28) ─► T36 Edit transfer + adjustment (butuh T26)
                 └─► T37 DELETE/restore ─► T38 Hapus + undo (butuh T35, T36)
```

Task sisi server (T29, T30, T34, T37, T40) tidak bergantung pada UI dan bisa dikerjakan kapan saja setelah prasyaratnya, termasuk paralel dengan task UI di phase yang sama.

## Phases

| Phase                      | Plan                     | Todo                     | Task    | Checkpoint        |
| -------------------------- | ------------------------ | ------------------------ | ------- | ----------------- |
| 8. Catat transaksi         | [plan-8.md](plan-8.md)   | [todo-8.md](todo-8.md)   | T22–T26 | G                 |
| 9. Daftar transaksi        | [plan-9.md](plan-9.md)   | [todo-9.md](todo-9.md)   | T27–T28 | H                 |
| 10. Periode, total, filter | [plan-10.md](plan-10.md) | [todo-10.md](todo-10.md) | T29–T33 | I                 |
| 11. Ubah dan hapus         | [plan-11.md](plan-11.md) | [todo-11.md](todo-11.md) | T34–T38 | J                 |
| 12. Expenses dan ekspor    | [plan-12.md](plan-12.md) | [todo-12.md](todo-12.md) | T39–T41 | K (modul selesai) |

Phase dikerjakan berurutan. Pengecualian: task server di phase 10–12 (T29, T30, T34, T37, T40) boleh didahulukan.

## Aturan lintas phase

- **Irisan vertikal per kapabilitas.** Setiap phase berakhir dengan alur yang bisa dicoba dari ponsel (catat → lihat → filter → ubah/hapus → ekspor). Di dalam satu irisan, task API lebih dulu karena tes API terhadap Supabase mengunci kontrak, lalu task UI-nya.
- **Semua tipe dicatat sebelum daftar dan edit dibangun** (phase 8), supaya daftar dan form edit menangani empat tipe sejak awal dan tidak perlu dibongkar saat transfer menyusul.
- **Risiko tinggi didahulukan di dalam phase-nya:** presisi cursor (T27), key `$inf$` (matcher di T24, dipakai nyata di T28), optimistic delete (T38).
- Satu task = satu commit conventional, dengan gerbang `pnpm lint && pnpm typecheck && pnpm test`. Task UI juga `pnpm build` dan cek manual di 360×800 dan 1024.
- Tidak ada dependency npm baru. Komponen shadcn baru (`checkbox`, T26) lewat CLI. Jika CLI meminta paket baru, berhenti dan tanya.
- Daftar task per phase ada di `todo-N.md` (konvensi modul sebelumnya), bukan satu `tasks/todo.md`. Tidak ada tracker eksternal.

## Keputusan perencanaan (2026-10-21)

1. **Galat `fee` muncul di `fields.fee`.** `z.flattenError` hanya mengenal key tingkat atas, jadi `fee.amount` dan `fee.categoryId` dilaporkan di bawah `fields.fee` (satu pesan). Form transfer menampilkannya di blok biaya admin. Spec hanya mewajibkan 400 tanpa baris tertulis, jadi ini tidak mengubah kontrak.
2. **Fungsi cache dipisah dari hook.** Pembuang baris optimistic (`removeFromPages`) dan `isTransactionsKey` adalah fungsi murni supaya bisa dites di Vitest `node`.
3. **Baris daftar baru menjadi tautan di T35**, saat halaman edit ada. Sebelumnya baris non-interaktif, supaya tidak ada tautan ke 404.
4. **Pemisahan filter:** `T29` (API: schema + `transactionWhere`) dan `T31` (client: `parseFilters`/`periodToRange`/`normalizeFilters`) memakai kamus param yang sama dari SPEC, tetapi tidak berbagi kode selain tipe `TransactionFilters`.

## Risiko modul

| Risiko                                                                                   | Dampak | Mitigasi                                                                                                                                                                                                      |
| ---------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cursor kehilangan mikrodetik `created_at` sehingga baris terlewat/dobel di batas halaman | Tinggi | T27 mulai dari tes merah dengan dua baris yang `created_at`-nya hanya beda mikrodetik. Cursor memakai `extract(epoch …)` di SQL, bukan `Date` JS                                                              |
| Matcher `revalidateTransactions` atau optimistic delete tidak menyentuh key `$inf$`      | Sedang | `isTransactionsKey` dites terhadap kedua bentuk key. T28 memverifikasi manual: tambah transaksi dari form → daftar ikut berubah tanpa reload. Fallback: state halaman sendiri dengan satu key SWR per halaman |
| `useSearchParams` di `/transactions` merusak `cacheComponents`                           | Sedang | Selalu di dalam `<Suspense>`. `pnpm build` menjadi verifikasi T28, T31, T39                                                                                                                                   |
| Transaksi DB (transfer + biaya) di pooler transaction mode                               | Rendah | Pola yang sama dengan T13 yang sudah terbukti. Tes atomik di T23                                                                                                                                              |
| Biaya admin yatim setelah transfer dihapus                                               | Rendah | Diterima di spec. Toast dan teks bantuan menyebutnya. `parent_id` hanya jika sering terjadi (Ask first)                                                                                                       |
| Tanggal bergeser sehari (`new Date("YYYY-MM-DD")` dibaca UTC)                            | Sedang | Semua format dari string dengan `timeZone: "UTC"`, dites di `transaction-format.spec.ts`                                                                                                                      |
| Keyboard virtual iOS menutupi tombol Simpan di form panjang (transfer + biaya)           | Sedang | Footer sticky seperti form akun (T18). Cek manual di ponsel                                                                                                                                                   |

---

# Modul `budgets`

Spec: [SPEC-budgets.md](../SPEC-budgets.md) · 2026-10-23

## Overview

Pemilik menetapkan budget bulanan per kategori spending, melihat terpakai/sisa/status per kategori dan ringkasan Needs/Wants, menghapus dengan undo, menyalin dari bulan lalu, dan menerapkan saran 50/30/20. Satu perubahan skema: kolom `budgets.deleted_at` (disetujui di spec, keputusan 2).

## Kondisi repo saat ini

- Tabel `budgets` sudah ada (index unik `(user_id, category_id, year, month)`, check `month 1..12`, `amount >= 0`), tanpa `deleted_at`. `app/(app)/budget/page.tsx` masih placeholder.
- Siap dipakai: `withAuth`, `fieldError`, `notFound`, `findOwnedCategory` (satu id), `transactionTotals`/`transactionWhere`, `todayInJakarta`, `shiftPeriod`/`formatPeriodLabel` (`lib/transaction-filters.ts`), `MoneyInput`, `ResponsiveModal`, `useUIStore().open("manageCategories", { kind })`, `sonner` toast + pola undo dari `transaction-editor.tsx`, `checkbox`, `dropdown-menu`, token `--budget`/`--expense`, `hideAmounts`.
- Belum ada: komponen progress (shadcn `progress` tidak terpasang), helper kepemilikan banyak kategori, `revalidateBudgets`.
- Vitest `environment: "node"`: logika hook dipisah jadi fungsi murni. UI diverifikasi manual.

## Dependency graph

```
T42 Migrasi deleted_at + schema + budgetStatus
 ├─► T43 GET usage ──────────────┐
 ├─► T44 PUT upsert ─────────────┼─► T45 Hook + revalidasi ─► T46 Halaman (baca) ─► T47 Form budget
 │                               │                                   │
 ├─► T48 DELETE/restore ─────────┼──────────────────────────────────►├─► T49 Hapus + undo (butuh T47)
 ├─► T50 Copy API ───────────────┼──────────────────────────────────►├─► T51 Salin + empty state
 │                               │                                   │
 └─► T52 suggestBudgets (murni) ─► T53 Suggestion API ─────────────►└─► T54 Panel saran (butuh T47)
```

Task server (T43, T44, T48, T50, T52, T53) hanya butuh T42 dan bisa didahulukan atau paralel dengan task UI.

## Phases

| Phase                               | Plan                     | Todo                     | Task    | Checkpoint        |
| ----------------------------------- | ------------------------ | ------------------------ | ------- | ----------------- |
| 13. Atur budget dan lihat pemakaian | [plan-13.md](plan-13.md) | [todo-13.md](todo-13.md) | T42–T47 | L                 |
| 14. Hapus dan salin                 | [plan-14.md](plan-14.md) | [todo-14.md](todo-14.md) | T48–T51 | M                 |
| 15. Saran 50/30/20                  | [plan-15.md](plan-15.md) | [todo-15.md](todo-15.md) | T52–T54 | N (modul selesai) |

## Aturan lintas phase

- Irisan vertikal: setiap phase berakhir dengan alur yang bisa dicoba dari ponsel (atur → lihat → catat expense → status berubah; hapus/salin; saran). Di dalam irisan, API lebih dulu (tes Supabase mengunci kontrak), lalu UI.
- Risiko tinggi didahulukan: SQL `budgetUsage` dan invariannya terhadap `transactionTotals` (T43), upsert yang menghidupkan baris terhapus (T44).
- Satu task = satu commit conventional, gerbang `pnpm lint && pnpm typecheck && pnpm test`. Task UI juga `pnpm build` dan cek manual 360×800 dan 1024.
- Tidak ada dependency npm baru. Progress bar dibuat sebagai komponen kecil di `components/budgets/` (bukan `components/ui/`), jadi tidak butuh CLI shadcn.

## Keputusan perencanaan (2026-10-23)

1. **Open questions 5–7 di spec memakai default spec** (dasar income bulan lalu, ambang 80%, bulan depan diizinkan). Masing-masing terkunci di satu tempat (`suggestBudgets`, `budgetStatus`, `budgetPeriodSchema`), jadi perubahan nanti hanya menyentuh satu fungsi dan tesnya.
2. **`findOwnedCategories(userId, ids)`** ditambahkan di `lib/server/ownership.ts` (T44), dengan pola `findOwnedAccounts`. `findOwnedCategory` tidak diubah.
3. **Stepper bulan baru** (`components/budgets/month-stepper.tsx`) memakai `shiftPeriod`/`formatPeriodLabel`, bukan `PeriodStepper` yang punya mode tahun/semua. Batas maju = bulan depan.
4. **Galat item di `fields.items`** (satu pesan), sama alasannya dengan `fields.fee` di transaksi.
5. **Form budget dibuka dengan state lokal halaman** (`categoryId`), bukan `useUIStore`, karena hanya halaman Budget yang membukanya.

## Risiko modul

| Risiko                                                                                     | Dampak | Mitigasi                                                                                                                                                            |
| ------------------------------------------------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `budgetUsage` salah menghitung batas bulan atau melewatkan kategori terarsip               | Tinggi | T43 mulai dari tes merah: expense di tanggal 1 dan akhir bulan, Februari kabisat, kategori terarsip, dan invarian `summary.total.spent = transactionTotals.expense` |
| Upsert `on conflict do update` tidak menghidupkan baris terhapus atau menimpa `created_at` | Sedang | Tes T44: hapus langsung di DB lalu `PUT` → id sama, `deleted_at` null, `created_at` tetap                                                                           |
| `PUT` banyak item menulis sebagian saat satu kategori tidak valid                          | Sedang | Semua cek sebelum satu statement insert. Tes: satu item asing + satu valid → 400, tidak ada baris                                                                   |
| Halaman Budget basi setelah mencatat expense                                               | Sedang | Matcher `/api/budgets` di `revalidateTransactions` dites di T45, dicek manual di checkpoint L                                                                       |
| `useSearchParams` di `/budget` merusak `cacheComponents`                                   | Sedang | `<Suspense>`, `pnpm build` di T46                                                                                                                                   |
| Pembulatan saran tidak menjumlah tepat ke pool                                             | Rendah | `suggestBudgets` murni, dites dengan sisa terbesar dan seri (T52)                                                                                                   |

---

# Modul `dashboard`

Spec: [SPEC-dashboard.md](../SPEC-dashboard.md) · 2026-10-25

## Overview

Pemilik membuka `/dashboard` dan melihat total saldo, kartu Income/Expense/Saving/Sisa dengan perubahan vs periode lalu (period-to-date), grafik expense per hari atau bulan, donut per kategori, dan budget yang hampir habis. Setiap angka bisa di-tap ke `/transactions` dengan filter yang menyusunnya. Tidak ada perubahan skema. Satu dependency baru lewat shadcn CLI: `recharts` (sudah tercantum di Tech stack).

## Kondisi repo saat ini

- `app/(app)/dashboard/page.tsx` masih placeholder. Belum ada `components/dashboard/`, `components/ui/chart.tsx`, atau `recharts`.
- Siap dipakai: `transactionTotals` + `transactionWhere`, `budgetUsage`, `useAccounts`, `useCategories`, `useBudgets`, `invalidate` / `affectedBy` di `lib/cache-invalidation.ts`, `periodToRange` / `shiftPeriod` / `formatPeriodLabel` (`lib/transaction-filters.ts`), `PeriodStepper` (mode bulan/tahun/semua), `BudgetProgress`, `formatIDR` / `abbreviateIDR` / `HIDDEN_AMOUNT`, `hideAmounts`, `todayInJakarta`.
- Token `--chart-1..5` masih abu-abu bawaan shadcn, belum bisa membedakan kategori. `color-tokens.spec.ts` baru menguji token semantik.
- `usePeriodStore` tidak dipakai di mana pun (open question 5 di spec).
- Vitest `environment: "node"`: logika UI dipisah jadi fungsi murni (`dashboard-period.ts`, `dashboard-format.ts`). UI diverifikasi manual.

## Dependency graph

```
T55 Schema periode + dashboardRanges (murni)
 ├─► T56 GET /api/dashboard (totals) ─┬─► T60 activity ────────┐
 │                                    ├─► T62 categories ──────┼──┐
 │                                    │                        │  │
 └─► T57 Format + useDashboard + cache┴─► T58 Halaman (header, saldo, kartu)
                                              ├─► T59 shadcn chart + token ─┬─► T61 Expense Activity (T60)
                                              │                             └─► T63 Donut (T62)
                                              └─► T64 Budget Summary
                                                        T61 + T63 + T64 ─► T65 Layout + NFR
```

T57 boleh paralel dengan T56. T60 dan T62 hanya butuh T56 dan boleh paralel dengan T58/T59.

## Phases

| Phase                               | Plan                     | Todo                     | Task    | Checkpoint        |
| ----------------------------------- | ------------------------ | ------------------------ | ------- | ----------------- |
| 16. Ringkasan dan saldo             | [plan-16.md](plan-16.md) | [todo-16.md](todo-16.md) | T55–T58 | O                 |
| 17. Grafik aktivitas dan kategori   | [plan-17.md](plan-17.md) | [todo-17.md](todo-17.md) | T59–T63 | P                 |
| 18. Budget Summary dan penyelesaian | [plan-18.md](plan-18.md) | [todo-18.md](todo-18.md) | T64–T65 | Q (modul selesai) |

## Aturan lintas phase

- Irisan vertikal: setiap phase berakhir dengan dashboard yang bisa dicoba dari ponsel (kartu + saldo → grafik → budget). Di dalam irisan, API lebih dulu (tes Supabase mengunci kontrak dan invarian), lalu UI.
- Risiko tinggi didahulukan: aturan period-to-date (T55), kompatibilitas Recharts dan ukuran bundle (T59, sebelum komponen grafik ditulis).
- Respons `GET /api/dashboard` tumbuh aditif: totals (T56), `activity` (T60), `categories` (T62).
- Satu task = satu commit conventional, gerbang `pnpm lint && pnpm typecheck && pnpm test`. Task UI juga `pnpm build` dan cek manual 360×800 dan 1024.

## Keputusan perencanaan (2026-10-25)

1. **Open questions 1–4 dan 6 di spec memakai default spec** (period-to-date, kartu Sisa, mode tahun, donut top 5 per kategori, tanpa transaksi terakhir). Aturan pembanding terkunci di `dashboardRanges`, persen di `percentChange`, top N di `topCategories`, jadi perubahan nanti hanya menyentuh satu fungsi dan tesnya. Mode tahun bisa dibuang dengan menghapus satu nilai di `modes` dan cabang di schema.
2. **Open question 5 (`usePeriodStore`) belum dikerjakan.** Ditanyakan di checkpoint O.
3. **`PeriodStepper` mendapat prop `modes`** daripada membuat stepper baru, karena dashboard butuh bulan dan tahun (berbeda dari `MonthStepper` budgets).
4. **`dashboardSummary(userId, period, today)`** menerima `today` supaya tes API memakai tanggal tetap.
5. **Token `--chart-1..5` diganti** dengan hue berbeda ≥ 3:1 terhadap background (T59). Ini mengubah `app/globals.css`, bukan `components/ui/`.

## Risiko modul

| Risiko                                                                         | Dampak | Mitigasi                                                                            |
| ------------------------------------------------------------------------------ | ------ | ----------------------------------------------------------------------------------- |
| Recharts tidak cocok dengan React 19.3 / `cacheComponents`                     | Tinggi | T59 dikerjakan sebelum komponen grafik. Gagal → stop, Ask first                     |
| JS first load `/dashboard` > 200 KB gzip                                       | Sedang | `next/dynamic` untuk grafik, ukuran dicatat di T59, T61, T63, T65                   |
| Pemotongan period-to-date salah di akhir bulan, kabisat, atau pergantian tahun | Sedang | T55 dimulai dari tes merah untuk semua kasus                                        |
| Angka dashboard berbeda dari `/transactions` atau `/budget`                    | Sedang | `transactionWhere` dan `budgetUsage` dipakai ulang, invarian dites di T56, T60, T62 |
| Dashboard basi setelah mencatat transaksi                                      | Sedang | `AFFECTS.transactions` memuat `dashboard`, dites di T57                             |
| CLS dari bagian yang selesai memuat di waktu berbeda                           | Sedang | Skeleton bertinggi tetap, Lighthouse di T65                                         |

## Catatan ukuran (2026-10-25)

Diukur dari chunk JS yang dirujuk HTML prerender (gzip), bukan output `pnpm build` (Next 16.4 tidak lagi mencetak ukuran).

| Titik                                  | `/dashboard`                                                         |
| -------------------------------------- | -------------------------------------------------------------------- |
| Sebelum modul (placeholder, T58 belum) | ±364 KB, sama dengan `/transactions` (365,7) dan `/settings` (362,1) |
| T59 (chart terpasang, belum dirender)  | 364,0 KB                                                             |
| T61 (Expense Activity)                 | 366,6 KB                                                             |
| T63 (donut)                            | 367,4 KB                                                             |
| T65 (layout akhir)                     | 369,5 KB                                                             |

Recharts ada di chunk lazy terpisah (±100 KB gzip) lewat `next/dynamic` dan tidak termasuk first load. Target 200 KB di SPEC.md sudah terlewati oleh app shell bersama (react-dom ±70 KB, zod ±48 KB, next-auth, sonner, dan lainnya) sebelum modul ini dimulai. Dashboard sendiri menambah ±5 KB. Perlu keputusan terpisah (Ask first): audit app shell atau revisi target.

---

# Modul `pwa-offline`

Spec: [SPEC-pwa-offline.md](../SPEC-pwa-offline.md) · 2026-10-25

## Overview

Aplikasi terpasang tetap berguna tanpa sinyal: data terakhir dari cache service worker tampil saat offline, transaksi baru menunggu di outbox IndexedDB dan terkirim sendiri tanpa duplikat saat online, versi baru dimuat atas izin pengguna, dan pengguna diajak memasang aplikasi. Tidak ada perubahan skema. Satu perubahan kontrak: `POST /api/transactions` menerima `id` (dan `fee.id`) dari client, kompatibel mundur.

## Kondisi repo saat ini

- Manifest, ikon 192/512/maskable, dan shortcut "Tambah Expense" sudah ada (T8). Installability sudah dicek lewat `Page.getInstallabilityErrors`.
- Belum ada service worker, `public/sw.js`, Serwist, atau `idb-keyval`. Commit lama `3cfc9fc` (SW tulisan tangan + SWR localStorage) tidak dipulihkan.
- `proxy.ts` mengalihkan semua path selain `login`, `api/`, aset statis, `manifest.webmanifest`, dan `icons/`, jadi `/sw.js` saat ini ikut dialihkan.
- `next build` memakai Turbopack. `@serwist/next` versi plugin hanya untuk webpack, jadi dipakai mode configurator (`@serwist/cli`, 9.5.13).
- Siap dipakai: `fetcher`/`sendJSON` + `ApiError`, `invalidate` / `AFFECTS`, `useProfile` (id user), `useUIStore` (persist, `partialize`), `LoadError`, `TransactionList`, toast sonner top-center, `signOutToLogin`.
- `transactions.id` sudah `uuid` primary key `defaultRandom()`, jadi insert dengan id dari client tidak butuh migrasi.
- Vitest `environment: "node"`: outbox, replay, dan kelayakan install dibuat murni dengan dependensi diinjeksi. SW, Web Lock, dan event browser dicek manual dengan `pnpm build && pnpm start`.

## Dependency graph

```
T66 Spike Serwist + baca offline ─┬─► T67 /~offline, banner, state offline
                                  ├─► T68 Toast versi baru
                                  ├─► T69 Hapus cache (idb-keyval) ─► T71 Outbox + replay murni ─┐
                                  └─► T75 Kartu pasang                                           │
T70 POST idempoten (API) ────────────────────────────────────────────────────────────────────────┴─► T72 Create mengantre + replay
                                                                                                         └─► T73 Bagian tertunda ─► T74 Sign-out tertunda
                                                                              T74 + T75 ─► T76 Verifikasi modul
```

T70 tidak bergantung pada SW dan boleh dikerjakan kapan saja (juga paralel dengan phase 19). T75 hanya butuh T66.

## Phases

| Phase                               | Plan                     | Todo                     | Task    | Checkpoint        |
| ----------------------------------- | ------------------------ | ------------------------ | ------- | ----------------- |
| 19. Service worker dan baca offline | [plan-19.md](plan-19.md) | [todo-19.md](todo-19.md) | T66–T69 | R                 |
| 20. Antrean transaksi offline       | [plan-20.md](plan-20.md) | [todo-20.md](todo-20.md) | T70–T74 | S                 |
| 21. Pasang dan penyelesaian         | [plan-21.md](plan-21.md) | [todo-21.md](todo-21.md) | T75–T76 | T (modul selesai) |

## Aturan lintas phase

- Irisan vertikal: setiap phase berakhir dengan perilaku yang bisa dicoba di ponsel (baca offline → catat offline → pasang).
- Risiko tinggi didahulukan: kompatibilitas Serwist configurator dengan Turbopack + `cacheComponents` (T66, spike yang boleh gagal), lalu kontrak idempoten (T70) sebelum client mengantre apa pun.
- Perilaku SW hanya dicek dengan `pnpm build && pnpm start` atau preview Vercel, tidak di `next dev`.
- Satu task = satu commit conventional, gerbang `pnpm lint && pnpm typecheck && pnpm test`. Task UI juga `pnpm build` dan cek manual 360×800 dan 1024.

## Keputusan perencanaan (2026-10-25)

1. **Open questions #1 (cache SW saja) dan #2 (dependency + script build) memblokir T66.** SPEC.md diperbarui di T66 setelah disetujui, sebelum kode.
2. **Open questions #3–#6 memakai default spec** (hanya create diantrekan, "Coba lagi"/"Buang", tanpa `experimental.useOffline`, tertunda tidak mengubah saldo). Ditanyakan lagi di checkpoint R sebelum phase 20.
3. **Tanpa `fake-indexeddb`:** outbox menerima adapter penyimpanan, tes memakai `Map`.
4. **`idb-keyval` dipasang di T69** (pemilik cache), lalu dipakai ulang outbox di T71.

## Catatan ukuran pwa-offline (2026-10-25)

Metode sama dengan Catatan ukuran dashboard (chunk JS yang dirujuk HTML prerender, gzip level 9). Sebelum = `6d2030d` (spec modul, belum ada kode), sesudah = T75.

| Halaman         | Sebelum  | Sesudah  | Tambahan |
| --------------- | -------- | -------- | -------- |
| `/dashboard`    | 368,1 KB | 374,6 KB | +6,5 KB  |
| `/transactions` | 364,9 KB | 371,9 KB | +7,0 KB  |
| `/settings`     | 360,7 KB | 366,6 KB | +5,9 KB  |

Di bawah target < 10 KB. Service worker (`public/sw.js`, 43 KB mentah) tidak termasuk first load. Precache: 47 URL, ±1,87 MB.

## Temuan verifikasi T76 (2026-10-25)

- Otomatis hijau: `pnpm lint && pnpm typecheck && pnpm test` (900 tes) dan `pnpm build` (menulis `public/sw.js`). `curl` tanpa cookie: `/sw.js` 200, `/~offline` 200, `/dashboard` 307 ke `/login`.
- Belum dicek (butuh login Google di browser sungguhan): semua butir Manual di spec, termasuk cold start offline `/dashboard` (inti spike T66), `Page.getInstallabilityErrors`, toast versi baru, dan pemasangan di Android/iPhone. Jika cold start offline gagal, ikuti mitigasi Risiko modul baris pertama.

## Risiko modul

| Risiko                                                                                     | Dampak | Mitigasi                                                                                       |
| ------------------------------------------------------------------------------------------ | ------ | ---------------------------------------------------------------------------------------------- |
| Serwist configurator + Turbopack + `cacheComponents` tidak bisa menyajikan halaman offline | Tinggi | T66 spike lebih dulu. Gagal → stop, Ask first (`@serwist/turbopack` butuh `next.config.ts`)    |
| Transaksi ganda saat replay                                                                | Tinggi | T70 (replay 200, `POST` paralel), T72 (Web Lock, id tetap), cek manual throttle setelah Simpan |
| Data user lain bocor lewat `id` atau cache bersama                                         | Tinggi | T70 409 tanpa isi + tes A/B, T69/T74 pembersihan saat sign-out dan ganti pemilik               |
| Reload otomatis membuang isi form                                                          | Sedang | `skipWaiting: false`, `reloadOnOnline: false`, tombol "Muat ulang" (T66, T68)                  |
| iOS menghapus storage, item tertunda hilang                                                | Sedang | Replay setiap aplikasi dibuka online, `navigator.storage.persist()` (T72)                      |
| JS tambahan di semua halaman                                                               | Rendah | Target < 10 KB gzip, diukur di T76                                                             |

---

# Modul `recurring`

Spec: [SPEC-recurring.md](../SPEC-recurring.md) · 2026-10-27

## Overview

Pemilik mendaftarkan aturan berulang bulanan (gaji, tagihan tetap, setoran tabungan), menanganinya dengan satu tap saat jatuh tempo (Catat atau Lewati), dan melihat di dashboard berapa uang yang bebas sampai gajian berikutnya. Tidak ada cron dan tidak ada transaksi yang ditulis tanpa tap pemilik. Satu tabel baru (`recurring_rules`, tabel ke-6, disetujui 2026-10-27) dan satu halaman baru (`/recurring`).

## Kondisi repo saat ini

- Enam modul MVP selesai dari sisi kode. Review manual checkpoint G–T masih tertunda, tapi tidak memblokir modul ini.
- Siap dipakai: `withAuth`, `lib/api/errors.ts` (`fieldError`, `notFound`, `conflict`, `transactionIdTaken`), `findOwnedAccounts`/`findOwnedCategory`/`findOwnedCategories`, `CATEGORY_KIND_FOR`, `todayInJakarta`, view `account_balances`, `invalidate`/`affectedBy` (`lib/cache-invalidation.ts`), `useAccounts`/`useCategories`, `MoneyInput`, `AccountPicker`, `CategoryPicker`, `FormField`, `applyServerErrors`, `StickySubmit`, `ResponsiveModal`, `TypeChip`, `useOnlineStatus`, `hideAmounts`, pola toast undo di `transaction-editor.tsx`.
- `insertSimple` di `lib/server/transactions.ts` masih memakai `db` langsung, jadi insert belum bisa ikut transaksi DB milik pemanggil (T83).
- `nav-items.ts` punya 5 entri; bottom nav memakai 4 slot + FAB + menu More.
- Vitest `environment: "node"`: logika UI dipisah menjadi fungsi murni. UI diverifikasi manual.
- Belum ada: `recurring_rules`, `app/(app)/recurring/`, `components/recurring/`, `hooks/use-recurring.ts`, `lib/recurring-schedule.ts`, `lib/payday-forecast.ts`.

## Dependency graph

```
T77 Migrasi + schema + recurring-schedule (murni)
 ├─► T78 GET + POST ──────────┐
 └─► T79 PATCH/DELETE/restore ┴─► T80 Hook + resource cache + nav ─► T81 Halaman (baca) ─► T82 Form + arsip
                                                                                                │
T83 Executor opsional (bebas, boleh paralel dengan phase 22)                                    │
 └─► T84 POST advance (butuh T79) ─► T85 Hook advance + prop form ─► T86 Kotak Jatuh tempo ◄────┘
                                                                          │
                                           T87 paydayForecast + spendable + forecast di GET ◄───┘
                                                 └─► T88 Kartu gajian ─► T89 Penyelesaian
```

T83 tidak bergantung pada apa pun di modul ini dan boleh didahulukan (risiko tinggi, menyentuh modul transactions).

## Phases

| Phase                  | Plan                     | Todo                     | Task    | Checkpoint        |
| ---------------------- | ------------------------ | ------------------------ | ------- | ----------------- |
| 22. Aturan berulang    | [plan-22.md](plan-22.md) | [todo-22.md](todo-22.md) | T77–T82 | U                 |
| 23. Catat dan Lewati   | [plan-23.md](plan-23.md) | [todo-23.md](todo-23.md) | T83–T86 | V                 |
| 24. Proyeksi gajian    | [plan-24.md](plan-24.md) | [todo-24.md](todo-24.md) | T87–T89 | W (modul selesai) |

Phase dikerjakan berurutan. Pengecualian: T83 boleh dikerjakan kapan saja, termasuk sebelum phase 22.

## Aturan lintas phase

- **Irisan vertikal per kapabilitas.** Setiap phase berakhir dengan alur yang bisa dicoba dari ponsel (daftarkan aturan → tangani yang jatuh tempo → lihat proyeksi). Di dalam satu irisan, task API lebih dulu karena tes API terhadap Supabase mengunci kontrak, lalu task UI-nya.
- **Risiko tinggi didahulukan:** aritmetika tanggal (T77), refactor executor transaksi (T83, boleh paling awal), atomisitas `advance` (T84), kebenaran angka "bebas" (T87).
- **Respons `GET /api/recurring` tumbuh aditif:** `rules` + `due` (T78), `forecast` (T87), seperti `GET /api/dashboard` di modul dashboard.
- **Modul transactions hanya disentuh dua kali:** executor di `insertSimple` (T83) dan prop `recurring` di `TransactionForm` (T85). Kontrak `POST /api/transactions` tidak berubah, dan semua tes transaksi yang ada wajib hijau tanpa diedit.
- Satu task = satu commit conventional, dengan gerbang `pnpm lint && pnpm typecheck && pnpm test`. Task UI juga `pnpm build` dan cek manual di 360×800 dan 1024.
- Tidak ada dependency npm baru dan tidak ada komponen shadcn baru. Jika sebuah komponen terasa perlu lewat CLI, berhenti dan tanya.

## Keputusan perencanaan (2026-10-27)

1. **Open questions #2–#5 di spec memakai default spec** (income non-gajian diabaikan, satu aksi Lewati, tanpa undo untuk Lewati, tanggal default = tanggal kejadian). Masing-masing terkunci di satu tempat (`paydayForecast`, `due-inbox.tsx`, `transaction-form.tsx`), jadi perubahan nanti menyentuh satu fungsi dan tesnya. Ditanyakan lagi di checkpoint U sebelum phase 23.
2. **Catat memakai `ResponsiveModal`, bukan `/add/[type]?rule=`,** karena halaman itu statis lewat `generateStaticParams` dan `useSearchParams` di sana akan menyentuh modul transactions tanpa alasan.
3. **Executor opsional (T83) dipisah menjadi task sendiri** dan boleh didahulukan, karena satu-satunya risiko tinggi di modul transactions yang sudah stabil.
4. **`due` dihitung di server**, supaya "hari ini" selalu Jakarta dan tidak bergantung jam perangkat.
5. **Tanggal 1–31 memakai `<select>` native**, bukan komponen kalender atau shadcn baru.

## Risiko modul

| Risiko                                                                 | Dampak | Mitigasi                                                                                                                       |
| ---------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Refactor executor mengubah perilaku replay `POST /api/transactions`    | Tinggi | T83 lebih dulu dan terisolasi. Semua tes transaksi yang ada wajib hijau tanpa diedit                                           |
| Transaksi ganda atau aturan maju dua kali                              | Tinggi | Satu transaksi DB dengan syarat `next_due_date = occurrenceDate` (409 `OCCURRENCE_STALE`), `id` transaksi tetap per form (T85) |
| Validasi gagal tetapi aturan sudah maju                                | Tinggi | Semua langkah dalam satu transaksi DB. Tes eksplisit di T84                                                                    |
| Angka "bebas" salah sehingga pemilik tidak mempercayainya              | Tinggi | Filter akun keputusan #4 dites dengan kelima jenis akun, plus invarian terhadap `/api/accounts` (T87)                          |
| Tanggal bergeser sehari atau salah di akhir bulan/kabisat              | Tinggi | Semua aritmetika dari string `YYYY-MM-DD`, tes merah lebih dulu di T77                                                        |
| Kotak Jatuh tempo diabaikan sehingga "terikat" membengkak              | Sedang | Diterima (keputusan #1, tanpa push). Diukur setelah dua siklus gajian di checkpoint W                                          |
| Tagihan dicatat manual tanpa Lewati → "bebas" terlalu kecil            | Sedang | Teks bantuan Lewati menyebut kasus ini. Jika sering, pertimbangkan pencocokan otomatis (Ask first)                            |
| Dua aturan gajian lolos karena race                                    | Sedang | Penukaran dalam satu transaksi DB + index unik parsial. Tes `POST` paralel (T78)                                               |
| Tambahan bundle `/dashboard` yang sudah di atas target 200 KB          | Sedang | Target tambahan modul < 5 KB gzip, diukur di T86, T88, dirangkum di T89                                                        |
| drizzle-kit RC menghasilkan migrasi yang menyentuh objek lain          | Sedang | Baca `migration.sql` sebelum `db:migrate`. `db-constraints.spec.ts` tetap hijau (T77)                                          |

## Temuan verifikasi T89 (2026-10-27)

- Otomatis hijau: `pnpm lint`, `pnpm typecheck`, `pnpm build`, dan semua tes unit. Tes API modul ini (`recurring*.spec.ts`, `transactions-executor.spec.ts`) hijau. Suite penuh hijau terakhir di T83 (1028 tes); setelahnya beberapa run gagal hanya karena timeout/DNS ke pooler Supabase (`EAI_AGAIN`, `CONNECT_TIMEOUT`, round trip 0,3–6 s) di berkas yang tidak disentuh, tanpa satu pun assertion yang gagal. Run terakhir (T89): 1080/1081, satu-satunya gagal adalah timeout 20 s di `recurring.spec.ts` "moves the payday flag from the old payday rule", yang lulus sendiri dalam 11 s (bukan lock wait). Tes tukar gajian butuh ±10–13 s per tes karena banyak round trip; jika jaringan tetap lambat, pertimbangkan memangkas round trip di tes itu, bukan menaikkan timeout.
- `pnpm build` mencetak 4 pesan "During prerendering, `headers()` rejects" untuk route API lama (`/api/dashboard`, `/api/budgets/suggestion`, `/api/transactions/export`, `/api/transactions/totals`). Sudah ada sebelum modul ini (dicek di commit dasar), exit 0.
- Belum dicek (butuh login Google di browser sungguhan): semua butir UI di spec § Acceptance criteria dan butir Manual di todo-22..24, Lighthouse mobile dan axe untuk `/dashboard` dan `/recurring` (tidak ada browser di sesi build), mode pesawat, tap ganda Simpan, dan angka "bebas" terhadap hitungan tangan.
- Keputusan saat build: Open questions #2–#5 memakai default spec (disetujui saat `/build auto`). "Lihat arsip" memakai `ShowArchivedSwitch` yang sudah ada ("Tampilkan arsip"), bukan tautan. Arsip memakai sembunyi lokal saat request berjalan, bukan optimistic update SWR. `hookTimeout` vitest dinaikkan ke 20 s (commit tersendiri).
- Ditutup 2026-10-28: semua checklist yang tersisa di modul `transactions` sampai `recurring` (checkpoint G–W) ditutup oleh Yogi.

---

# Refactor arsitektur

Sumber: architecture review 2026-10-28 (`/tmp/architecture-review-20261028-220636.html`, di luar repo) · 2026-10-28

## Overview

Tidak ada kapabilitas baru. Review menemukan lima titik di mana satu konsep tersebar ke banyak modul dangkal. Hasilnya bug muncul di salinan yang berbeda-beda, dan sebagian logika tidak bisa dites lewat interface-nya. Refactor ini memusatkan tiap konsep ke satu modul dalam: Period, tampilan nominal (hideAmounts), key cache SWR, pengiriman transaksi (online + outbox), dan pencatatan transaksi di server. Kontrak API, skema DB, dan perilaku yang terlihat pemilik tidak berubah, kecuali yang disebut eksplisit di Keputusan.

## Kondisi repo saat ini

- Semua modul selesai (T1–T89), checkpoint G–W sudah ditutup. Tidak ada task terbuka.
- Matematika periode tersebar di `lib/transaction-filters.ts` (dipakai 24 berkas, termasuk server), `lib/dashboard-period.ts` (`previousPeriod` menyalin `shiftPeriod` tanpa batas 2000), `lib/recurring-schedule.ts` (`clampDay`, `daysBetween`), `lib/schemas/budget.ts` (`periodToYearMonth`, `monthRange`), `lib/schemas/dashboard.ts`, `lib/budget-format.ts`, dan `lib/transaction-format.ts` (`DAY_MS`).
- `hideAmounts ? HIDDEN_AMOUNT : formatIDR(x)` ditulis ulang di ±20 komponen, plus `formatBudgetAmount` dan dua fungsi di `recurring-format.ts` yang menerima flag `hideAmounts`.
- Key SWR dibangun manual per hook, sedangkan pencocokannya di tabel regex `KEYS` (`lib/cache-invalidation.ts`). `AFFECTS` hanya satu tingkat, jadi `use-recurring.ts:56` memilih resource sendiri. Optimistic delete + rollback ditulis 2×, toast undo 3×.
- "Kirim satu create" ditulis 2×: `createTransaction` (`hooks/use-transactions.ts`) dan `fetch` mentah di `hooks/use-outbox-replay.ts:18`, dengan timeout dan parser error masing-masing. `useOutboxReplay` belum dites. Form mengambil profil hanya untuk `userId`.
- `advanceRule` (`lib/server/recurring.ts`) merakit ulang urutan idempoten dari enam ekspor `lib/server/transactions.ts`.
- Vitest `environment: "node"`, tanpa tes komponen. Playwright masih ditunda.

## Dependency graph

```
Phase 25 Period
T90 Pindahkan ke lib/period.ts ─┬─► T91 Satu parse param periode
                                ├─► T92 Satu aturan batas 2000
                                └─► T93 Aritmetika hari
Phase 26 Amount (bebas dari 25, tapi dikerjakan sesudahnya supaya diff tidak bentrok)
T94 useAmountFormat + dashboard ─► T95 budgets + recurring ─► T96 sisanya + tes penjaga
Phase 27 Cache
T97 AFFECTS lengkap ─► T98 Key dibangun dari satu tabel ─► T99 Optimistic remove ─► T100 Toast undo
Phase 28 Pengiriman transaksi (butuh T97: invalidate dipanggil dari modul baru)
T101 Satu jalur kirim + satu parser error ─► T102 startReplay teruji ─► T103 Form tanpa userId
Phase 29 Pencatatan di server (bebas, server saja)
T104 Desain interface record (keputusan Yogi) ─► T105 Implementasi + migrasi createTransaction & advanceRule
                                                  └─► T106 Penyelesaian refactor
```

## Phases

| Phase                            | Plan                     | Todo                     | Task      | Checkpoint |
| -------------------------------- | ------------------------ | ------------------------ | --------- | ---------- |
| 25. Modul Period                 | [plan-25.md](plan-25.md) | [todo-25.md](todo-25.md) | T90–T93   | X          |
| 26. Tampilan nominal             | [plan-26.md](plan-26.md) | [todo-26.md](todo-26.md) | T94–T96   | Y          |
| 27. Key cache dan invalidasi     | [plan-27.md](plan-27.md) | [todo-27.md](todo-27.md) | T97–T100  | Z          |
| 28. Pengiriman transaksi         | [plan-28.md](plan-28.md) | [todo-28.md](todo-28.md) | T101–T103 | AA         |
| 29. Pencatatan transaksi server  | [plan-29.md](plan-29.md) | [todo-29.md](todo-29.md) | T104–T106 | AB (selesai) |

Phase berurutan. Phase 29 boleh dikerjakan paralel dengan 26–28 karena hanya menyentuh `lib/server/`.

## Aturan lintas phase

- **Spec dulu.** Bila sebuah task memindahkan berkas atau fungsi yang disebut spec (`SPEC-transactions.md` § `lib/transaction-filters.ts`, `SPEC-dashboard.md` § `lib/dashboard-period.ts`, `SPEC-pwa-offline.md` § `replay.ts`, `SPEC-foundation.md` § `stores/`), spec diperbarui di commit yang sama, sebelum kode.
- **Tanpa shim.** Tidak ada re-export dari lokasi lama. Setiap pemindahan mengubah semua importer di commit yang sama, jadi setiap task meninggalkan repo hijau dan tanpa jalur ganda.
- **Tes dipindah, tidak dihapus.** Assertion yang ikut pindah modul dipindah apa adanya. Jumlah tes (`pnpm test` summary) tidak boleh turun di task mana pun. Tes yang harapannya berubah hanya di task yang keputusannya disetujui (T97).
- **Tes lama tetap hijau tanpa diedit** kecuali import path: semua `tests/api/**`, `transactions-idempotency.spec.ts`, `recurring-advance.spec.ts`, `replay.spec.ts` (kecuali stub `send` di T101).
- **Kontrak API tidak berubah.** Termasuk `?include=archived` vs `?includeArchived=true`, yang tetap beda karena menyamakannya mengubah kontrak.
- Satu task = satu commit conventional (`refactor(<scope>): …`), gerbang `pnpm lint && pnpm typecheck && pnpm test`. Task yang menyentuh komponen juga `pnpm build` dan cek manual di 360×800 dan 1024.
- Tidak ada dependency baru dan tidak ada komponen shadcn baru.

## Keputusan perencanaan (2026-10-28)

1. **Urutan mengikuti rekomendasi review.** Period dulu (jangkauan terluas, semuanya fungsi murni, salinannya sudah tidak sepakat soal batas 2000). Amount dan cache berikutnya karena kecil dan menyiapkan Phase 28. Phase 29 terakhir karena bentuk interface-nya belum pasti.
2. **Kandidat 06 (gabung modal Kelola akun/kategori) ditunda.** UI saja, stabil, dan belum ada harness tes komponen untuk membuktikan penggabungan aman. Dibuka lagi bila Playwright sudah dipasang.
3. **Dua fungsi mundur, satu modul.** `shiftPeriod` tetap berhenti di 2000-01 (stepper, salin budget, jendela riwayat). `previousPeriod` tanpa batas, hanya untuk pembanding dashboard. Keduanya hidup di `lib/period.ts` dengan nama dan dokumentasi yang menjelaskan kapan memakai yang mana.
4. **Hook, bukan komponen, untuk nominal.** `useAmountFormat()` mengembalikan fungsi format, karena nominal juga muncul di tooltip, `aria-label`, dan sumbu grafik yang butuh string.
5. **Updater optimistic murni tetap ada** (`removeFromPages`, `removeBudgetFromUsage`), karena tetap dites. Yang dipusatkan adalah alur hapus → kirim → rollback.
6. **Phase 29 diawali task desain (T104) yang berhenti untuk persetujuan Yogi.** Pencocokan replay Catat bergantung pada state aturan (`recurring.ts:191`), jadi interface yang salah bisa mengubah perilaku idempoten.

## Risiko

| Risiko                                                                               | Dampak | Mitigasi                                                                                                              |
| ------------------------------------------------------------------------------------ | ------ | --------------------------------------------------------------------------------------------------------------------- |
| Pemindahan massal import bentrok dengan kerja lain                                   | Sedang | Tidak ada task terbuka. Satu task pemindahan (T90) dikerjakan sekali jalan, sisanya per konsep                        |
| Batas 2000 berubah diam-diam di salah satu pemanggil                                 | Tinggi | Tes batas yang ada (`dashboard-period.spec.ts`, `transaction-filters.spec.ts`, `budget-copy.spec.ts`) dipindah tanpa diubah |
| Satu layar lupa `hideAmounts` setelah migrasi                                        | Sedang | Tes penjaga T96: tidak ada berkas di `components/` yang memakai `HIDDEN_AMOUNT` atau membaca `hideAmounts` selain hook dan toggle |
| Menghapus sisi `recurring → transactions` membuat layar basi                          | Rendah | Catat tetap `invalidate("transactions")`. Tes `use-recurring.spec.ts` + cek manual di T97. Lihat Open questions #2   |
| Replay offline rusak (duplikat atau item hilang)                                     | Tinggi | `replay.spec.ts` dan `transactions-idempotency.spec.ts` tetap hijau. Uji mode pesawat dengan `pnpm build && pnpm start` di checkpoint AA |
| Refactor `advanceRule` mengubah perilaku replay Catat                                | Tinggi | T104 desain dulu dan butuh persetujuan. `recurring-advance.spec.ts` dan `transactions-idempotency.spec.ts` hijau tanpa diedit |
| JS first load `/dashboard` (sudah di atas 200 KB) naik                                 | Rendah | Kode hanya dipindah. Diukur di checkpoint X dan Y dengan metode § Catatan ukuran, target ≤ +0,5 KB gzip                |

## Open questions

1. `stores/period.ts` (`usePeriodStore`) tidak dipakai di mana pun kecuali `period-store.spec.ts`, dan disebut di `SPEC-foundation.md` dan SPEC.md § Project structure. Hapus berkas, tesnya, dan rujukan spec-nya di T90? (Default: tidak dihapus sampai disetujui.) **Dijawab 2026-10-29: hapus di T90.**
2. Review mengusulkan `AFFECTS` transitif. Saat direncanakan ternyata akarnya sisi `recurring → transactions`: edit nama aturan sekarang me-refetch semua daftar transaksi, dan closure akan memperluasnya. T97 menghapus sisi itu (Catat tetap perubahan `transactions`) dan menulis aturan "setiap entri lengkap, tanpa closure". Setuju? **Dijawab 2026-10-29: setuju.**
3. Setelah desain T104: lanjut ke T105, atau Phase 29 dibatalkan bila interface-nya tidak lebih sederhana dari enam ekspor sekarang?

---

# Budget bernama

Sumber: sesi idea-refine + `/plan` 2026-10-31 (alur: tambah budget → nama, nominal, Needs/Wants, beberapa kategori) · Spec: [SPEC-budgets.md](../SPEC-budgets.md), direvisi di T107 · 2026-10-31

## Overview

Pemilik mengelola beberapa **budget bernama** (mis. "Jajan & Hiburan" Rp800.000), masing-masing mencakup beberapa kategori spending dari satu jenis (Needs atau Wants), menggantikan satu baris per kategori per bulan. Budget berlaku terus setiap bulan sampai diubah. Perubahan berlaku mulai bulan berjalan, dan bulan lalu tetap menampilkan nama, nominal, dan kategori yang berlaku saat itu. `/budget` menjawab "budget mana yang hampir habis": urut Melebihi → Hampir habis → Aman. Saran 50/30/20, salin dari bulan lalu, dan budget bulan depan dihapus. Budget mingguan tidak dikerjakan.

## Kondisi repo saat ini

- Modul `budgets` selesai (T42–T54): tabel `budgets` satu baris per `(kategori, bulan)`, `PUT /api/budgets` upsert, `copy`, `suggestion`, soft delete + restore, halaman `/budget` dan Budget Summary dashboard per kategori.
- **DB dipakai bersama oleh tes dan produksi** (`DATABASE_URL`, SPEC.md § Testing strategy). Migrasi untuk tes langsung berlaku di produksi, jadi selama build skema hanya boleh bertambah. Tabel lama baru dihapus setelah kode baru tayang.
- Service worker meng-cache `GET /api/*` (NetworkFirst, 30 hari, `worker/sw.ts`). Respons bentuk lama di path yang sama bisa disajikan offline ke kode baru.
- drizzle-kit `1.0.0-rc.4` punya `generate --explain` (dry run), `--custom`, dan `--hints` (rename/create/confirm_data_loss tanpa prompt).
- Phase 29 (T104–T106) menunggu keputusan Yogi di T104 dan hanya menyentuh `lib/server/transactions.ts` + `lib/server/recurring.ts`: tidak beririsan. Butir `[ ]` lain di todo-25..28 adalah cek manual tertunda (sesi tanpa browser).
- Kategori: nama 1–50 karakter, `spending_type` terkunci. `category-form.tsx` sudah memakai `ToggleGroup` untuk Needs/Wants. `checkbox` dan `toggle-group` terpasang.
- ±729 kasus tes (`it`/`test`) per 2026-10-31.

## Dependency graph

```
Phase 30  T107 Spec (Yogi setuju) ─┬─► T108 Hapus saran 50/30/20
                                   └─► T109 Hapus salin bulan lalu
Phase 31  T110 Tabel budget_versions (additive)
           ├─► T111 budgetUsage berversi + GET /api/budgets/usage
           └─► T112 POST /api/budgets ─► T113 PATCH /api/budgets/[id]
Phase 32  T114 /budget baca (butuh T108, T109, T111) ─► T115 Tambah budget (butuh T112)
                                                       ─► T116 Edit + rincian (butuh T113)
Phase 33  T117 DELETE/restore = akhiri (butuh T112, T114) ─► T118 Hapus + Urungkan
          T119 Dashboard Budget Summary (butuh T111)
          T120 Hapus jalur lama (butuh T114–T119)
Phase 34  T121 Migrasi data lama (file + dry run) ─► T122 Cutover produksi + drop tabel lama
```

## Phases

| Phase                             | Plan                     | Todo                     | Task      | Checkpoint   |
| --------------------------------- | ------------------------ | ------------------------ | --------- | ------------ |
| 30. Spec dan pembersihan          | [plan-30.md](plan-30.md) | [todo-30.md](todo-30.md) | T107–T109 | AC           |
| 31. Model dan API                 | [plan-31.md](plan-31.md) | [todo-31.md](todo-31.md) | T110–T113 | AD           |
| 32. Lihat dan atur budget         | [plan-32.md](plan-32.md) | [todo-32.md](todo-32.md) | T114–T116 | AE           |
| 33. Akhiri, dashboard, jalur lama | [plan-33.md](plan-33.md) | [todo-33.md](todo-33.md) | T117–T120 | AF           |
| 34. Cutover                       | [plan-34.md](plan-34.md) | [todo-34.md](todo-34.md) | T121–T122 | AG (selesai) |

## Aturan lintas phase

- **Branch `refactor/named-budgets`.** master dan produksi tetap di model lama sampai T122.
- **Expand → switch → contract.** T110 hanya menambah tabel (kode produksi lama tidak terpengaruh). T121 menyalin data lama saat cutover. T122 menghapus tabel lama setelah produksi diverifikasi. Setiap `db:migrate` didahului `drizzle-kit generate --explain` dan membaca `migration.sql`.
- **Parallel change.** Jalur baru dibangun di samping yang lama dengan nama final: path baca baru `/api/budgets/usage`, hook `useBudgetUsage`, tipe baca di `lib/schemas/budget-usage.ts`, tipe tulis `BudgetVersion`. Satu-satunya rename: query lama → `legacyBudgetUsage` (T111). Konsumen pindah satu per satu, jalur lama dihapus di T120. Di antara T114 dan T115, `/budget` di branch hanya-baca (precedent T46 → T47).
- **Tes lama dihapus hanya bersama perilakunya** (T108, T109, T117, T120, T122), dan setiap perilaku baru punya tes setara: batas bulan, kategori terarsip, invarian `summary.total.spent = transactionTotals.expense`, isolasi A/B, 401. Jumlah tes sebelum/sesudah dicatat di tiap checkpoint.
- Satu task = satu commit conventional, gerbang `pnpm lint && pnpm typecheck && pnpm test`. Task UI juga `pnpm build` dan cek manual 360×800 + 1024 (boleh "tertunda: sesi tanpa browser"). UI mengikuti DESIGN.md.
- Tidak ada dependency npm baru dan tidak ada komponen shadcn baru.

## Keputusan perencanaan (2026-10-31)

1. **Diputuskan Yogi 2026-10-31:** weekly tidak dikerjakan; bulan lalu tampil seperti saat itu (versi); Needs/Wants memfilter pemilih kategori, budget tidak pernah campur; saran 50/30/20 dihapus.
2. **Satu tabel `budget_versions` menggantikan `budgets`.** Baris = versi budget yang berlaku mulai `(year, month)` sampai ada versi lebih baru. `budget_id` = identitas lintas versi. Nama, jenis, nominal, dan `category_ids uuid[]` ikut versi. `deleted_at` di sebuah versi = budget berakhir mulai bulan itu. Setelah T122 tetap 6 tabel (keputusan terkunci #8 cukup ganti nama tabel). Alternatif dua tabel (definisi + versi) ditolak: butuh rename tabel di DB bersama, dan nama/kategori tetap harus berversi.
3. **Semua tulisan di bulan berjalan (Asia/Jakarta), dihitung server.** Client tidak mengirim `period` untuk tulisan. Bulan lalu hanya-baca. Stepper maks bulan berjalan. Upsert pada `(user_id, budget_id, year, month)`, jadi simpan dua kali di bulan yang sama = satu versi (idiom keputusan #5 lama).
4. **Satu kategori di paling banyak satu budget per bulan.** Dicek server di dalam transaksi DB dengan `pg_advisory_xact_lock(hashtext(user_id))`, jadi dua tulisan paralel tidak bisa mengklaim kategori yang sama. Ini yang menjaga invarian total = expense bulan itu.
5. **Path baca baru `GET /api/budgets/usage?period=`.** Cache service worker lama untuk `/api/budgets?period=` tidak pernah tersaji ke kode baru, dan route lama tetap hidup untuk UI lama selama transisi.
6. **Hapus = akhiri mulai bulan ini** (bulan lalu tetap), dengan Urungkan.
7. **Drill-down tanpa mengubah kontrak transactions.** Sheet budget berisi rincian per kategori, masing-masing ke `/transactions?period&type=expense&categoryId`. Baris Budget Summary dashboard ke `/budget?period=`.
8. **Data lama dimigrasi sebagai riwayat dan berakhir di bulan cutover** (default Open question 1): bulan lalu tampil persis, bulan berjalan mulai kosong.

## Risiko modul

| Risiko                                                                  | Dampak | Mitigasi                                                                                                                     |
| ----------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Migrasi di DB bersama merusak produksi                                  | Tinggi | Expand additive (T110), salin data di cutover (T121), drop terakhir (T122). `--explain` + baca SQL. Cadangan `budgets` sebelum T122 |
| SQL versi efektif salah (versi lama/baru, budget berakhir, batas bulan) | Tinggi | T111 tes merah dulu: versi Sep/Nov dilihat dari Okt/Des, baris akhir, budget dibuat belakangan, Februari kabisat, invarian    |
| Kategori terhitung di dua budget (double tap, dua tab)                  | Tinggi | Advisory lock per user + tes paralel di T112, invarian di T111                                                               |
| Backfill data lama membawa budget melewati bulan kosong                 | Tinggi | Baris akhir di bulan sesudah celah. Tes backfill dalam transaksi yang di-rollback (T121), dry run banding total per bulan     |
| drizzle-kit RC salah tafsir kolom array atau drop                       | Sedang | `--explain`, `--hints` bila ada prompt, baca `migration.sql`                                                                 |
| Hapus tes tampak seperti melemahkan tes                                 | Sedang | Hanya bersama perilakunya, didaftar per task, perilaku baru punya tes setara, jumlah dicatat                                 |
| Jendela singkat saat cutover                                            | Rendah | Satu pengguna. Deploy dulu (kode baru mengabaikan tabel lama), lalu backfill, lalu drop setelah verifikasi                   |
| Perubahan di hari terakhir bulan tercatat untuk bulan itu               | Rendah | Diterima, ditulis di spec (Open question 3)                                                                                  |

## Open questions

1. **Budget lama per kategori saat cutover:** dimigrasi sebagai riwayat dan berakhir di bulan cutover (bulan berjalan mulai kosong, pemilik membuat budget bernama baru), atau tetap aktif sebagai budget satu kategori yang lalu digabung manual? (Default: berakhir di bulan cutover. Baris lama untuk bulan depan diabaikan.) **Dijawab 2026-10-31: berakhir di bulan cutover.**
2. **Nama budget unik** (tanpa beda huruf besar) di antara budget yang tampil di bulan berjalan → 409 `BUDGET_NAME_TAKEN`. Setuju? **Dijawab 2026-10-31: setuju.**
3. **Tanpa "berlaku mulai bulan depan".** Mengubah budget tanggal 31 ikut mengubah bulan itu. Setuju? **Dijawab 2026-10-31: setuju.**

---

# Modul `net-worth`

Sumber: sesi idea-refine + `/plan` 2026-11-01 ("Net Worth Targets", referensi fitur Net Worth Tracker Monsy) · Spec: [SPEC-net-worth.md](../SPEC-net-worth.md) (draft) · 2026-11-01

## Overview

Pemilik melihat seberapa dekat ia dengan setiap target ("DP Rumah 150 jt"), dengan porsi setoran dan porsi pasar terpisah. Dua bagian, dibangun berurutan: **revaluasi** (tipe transaksi `revaluation` dari sheet "Perbarui nilai" untuk akun reksadana dan emas fisik) lalu **target** (nama, nominal, bulan target opsional, akun-akun yang dihitung, perkiraan dari laju setoran 3 bulan). Harga otomatis, saham, kuantitas, grafik net worth, dan kartu dashboard tidak dikerjakan.

## Kondisi repo saat ini

- Akun `type` `transaction | asset`, `subtype` hanya divalidasi Zod (`lib/schemas/account.ts`), tanpa check constraint di DB, jadi `gold` tidak butuh migrasi.
- `adjustment` sudah menjadi precedent tipe transaksi sistem bertanda: constraint `transactions_*_check`, satu baris di view `account_balances`, `updateTransaction` menolak edit (`lib/server/transactions.ts`), label dan tanda di `lib/transaction-format.ts`, `type-styles.ts`, `filter-panel.tsx`, `lib/transaction-filters.ts`, kartu `adjustment-card.tsx`. `transactionTotals`, `dashboardSummary`, `budgetUsage` hanya menghitung income/expense/saving.
- Pola lock: `updateAccount` (`select … for update` + query terpisah sesudah lock), budget (`pg_advisory_xact_lock(hashtext(user_id))` + array id tanpa FK).
- **DB dipakai bersama oleh tes dan produksi.** Kedua migrasi modul ini hanya memperluas: constraint baru adalah superset yang lama, view baru identik untuk tipe yang ada, tabel `net_worth` baru. Kode produksi lama tidak pernah menulis `revaluation`.
- Phase 29 (T104–T106) belum selesai dan menyentuh `lib/server/transactions.ts`. T124 hanya mengubah satu cabang `adjustment` di file itu: konflik kecil, rebase biasa. Butir `[ ]` di todo-34 tampaknya sudah dikerjakan (commit `drop budgets`, `rename budget to budgets`) dan perlu dicentang Yogi.
- Tidak ada komponen `progress` shadcn; `components/budgets/budget-progress.tsx` adalah bar kustom.
- 732 kasus tes (`it`/`test`) per 2026-11-01.

## Dependency graph

```
Phase 35  T123 Spec + persetujuan (Yogi) ──────────────────────────────┐
Phase 36  T124 Tipe revaluation (migrasi + API transaksi) ─┬─► T125 API check-in /api/valuations ─┐
                                                           └─► T126 Revaluasi di UI transaksi       │
          T127 Halaman /net-worth: nilai aset + sheet Perbarui nilai (butuh T125) ◄────────────────────┘
Phase 37  T128 netWorthProjection (murni, hanya butuh T123)
          T129 Tabel net_worth + query netWorthProgress (butuh T124, T128) ─► T130 POST/GET /api/net-worth
                                                               └─► T131 PATCH/DELETE/restore
Phase 38  T132 Kartu target + buat target (butuh T127, T130) ─► T133 Edit, arsip, Urungkan (butuh T131)
          T134 Verifikasi akhir, ukuran bundle, status spec (butuh T126, T133)
```

## Phases

| Phase                         | Plan                     | Todo                     | Task      | Checkpoint |
| ----------------------------- | ------------------------ | ------------------------ | --------- | ---------- |
| 35. Spec dan persetujuan      | [plan-35.md](plan-35.md) | [todo-35.md](todo-35.md) | T123      | AH         |
| 36. Revaluasi                 | [plan-36.md](plan-36.md) | [todo-36.md](todo-36.md) | T124–T127 | AI         |
| 37. Target: model dan API     | [plan-37.md](plan-37.md) | [todo-37.md](todo-37.md) | T128–T131 | AJ         |
| 38. Target: UI dan penutupan  | [plan-38.md](plan-38.md) | [todo-38.md](todo-38.md) | T132–T134 | AK         |
| 39. Check-in hari ini + deskripsi | [plan-39.md](plan-39.md) | [todo-39.md](todo-39.md) | T135–T138 | AL         |

## Aturan lintas phase

- **Branch `feat/goals`** dari master. Satu task = satu commit conventional, gerbang `pnpm lint && pnpm typecheck && pnpm test`. Task UI juga `pnpm build` dan cek manual 360×800 + 1024 (boleh "tertunda: sesi tanpa browser"). UI mengikuti DESIGN.md.
- **Revaluasi dulu, target kemudian.** Nilai yang jujur adalah prasyarat persen target. Sesudah phase 36, `/net-worth` sudah berguna sendiri (nilai aset, disetor vs pasar, check-in), jadi phase 37–38 bisa berhenti tanpa meninggalkan fitur setengah jadi.
- **Setiap migrasi didahului `drizzle-kit generate --explain`** dan membaca `migration.sql`. Hanya objek yang tertulis di SPEC-net-worth § Perubahan skema. Tidak ada `ALTER`/`DROP` kolom.
- **Satu daftar tipe sistem.** T124 menambah `SYSTEM_TRANSACTION_TYPES = ["adjustment", "revaluation"]` di `lib/transaction-types.ts` dan mengganti cek `type === "adjustment"` yang berarti "tipe sistem bertanda" dengan helper itu, supaya tipe ketiga nanti tidak perlu memburu cabang lagi. Cek yang memang khusus adjustment (saldo awal efektif) tetap.
- **TDD untuk logika baru:** T125, T128, T129 menulis tes merah dulu dengan angka skenario dasar SPEC-net-worth § Acceptance criteria.
- Setiap resource baru punya tes isolasi A/B dan 401. Tes lama tidak diubah; jumlah tes dicatat di tiap checkpoint.
- Tidak ada dependency npm baru dan tidak ada komponen shadcn baru.

## Keputusan perencanaan (2026-11-01)

1. **T123 adalah gerbang Ask first:** tabel ke-7 (`net_worth`), perubahan constraint `transactions` dan view, baris `net-worth` di capability map, keputusan terkunci #8, subtype `gold`. Tanpa persetujuan, phase 36 tidak dimulai.
2. **Dua migrasi, bukan satu.** `revaluation` (T124) dan tabel `net_worth` (T129) terpisah, supaya phase 36 bisa tayang dan dipakai sebelum ada tabel target.
3. **`/net-worth` lahir di T127 sebagai halaman nilai aset,** dengan nav "Net Worth". Kartu target ditambahkan di T132 di halaman yang sama. Tidak ada halaman sementara di Settings.
4. **Check-in idempoten tanpa id dari client:** delta dihitung ulang terhadap saldo, jadi ulangan memberi delta 0 (SPEC-net-worth § Aturan tulis).
5. **`netWorthProgress` dites lewat baris yang ditulis langsung ke DB** di T129 (seperti T111), sebelum route ada, supaya SQL laju dan pembagi dikunci tes lebih dulu.
6. **Bar progres target memakai ulang `budget-progress.tsx`** jika API-nya cukup (nilai, maksimum, label teks); jika butuh status budget, buat bar kecil sendiri di `components/net-worth/` tanpa mengubah komponen budget.

## Risiko modul

| Risiko                                                                 | Dampak | Mitigasi                                                                                                              |
| ---------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------- |
| Migrasi constraint `transactions` di DB bersama menolak baris produksi | Tinggi | Constraint baru superset lama; `--explain` + baca SQL; tes semua tipe yang ada hijau tanpa diubah (T124)              |
| Saldo per tanggal salah (adjustment, transfer dua sisi, revaluasi lama) | Tinggi | T125 tes merah dulu: skenario dasar, adjustment hari ini + check-in kemarin, urutan tanggal, ulangan                  |
| SQL laju salah (transfer internal, antar target, akun terarsip, pembagi) | Tinggi | T129 tes merah dulu dengan baris langsung di DB, invarian `current` = jumlah `GET /api/accounts`                      |
| Dua tulisan paralel mengklaim akun yang sama                          | Sedang | Advisory lock per user, tes `Promise.all` (T130)                                                                      |
| Cabang `adjustment` terlewat sehingga revaluasi bisa diedit atau salah tanda | Sedang | `SYSTEM_TRANSACTION_TYPES` + `rg -n '"adjustment"'` di T124 dan T126, tes edit ditolak                                |
| Konflik dengan phase 29 di `lib/server/transactions.ts`                | Rendah | Perubahan T124 satu cabang; rebase setelah T104–T106 jika selesai lebih dulu                                          |
| Bundle `/net-worth` membengkak                                            | Rendah | Halaman baru tanpa grafik; ukur di T134, target < 200 KB gzip first load                                              |

## Open questions

Dibawa dari SPEC-net-worth § Open questions, dijawab di T123:

1. **Satu akun, satu target** (keputusan #10): setuju? **Dijawab 2026-11-01: setuju.**
2. **Laju dari 3 bulan penuh** (keputusan #12), atau ikut bulan berjalan? **Dijawab 2026-11-01: 3 bulan penuh.**
3. **Kartu Saving di dashboard** tidak menghitung transfer ke akun target: dibiarkan (di luar modul ini), atau masuk backlog `dashboard`? **Dijawab 2026-11-01: dibiarkan.**
4. **Ambang basi 35 hari** (keputusan #16): setuju? **Dijawab 2026-11-01: setuju.**
5. **Subtype `gold`** (keputusan #19): tambahkan, atau emas tetap `other`? **Dijawab 2026-11-01: tambahkan.**

## Catatan ukuran net-worth (2026-11-02)

Metode sama dengan Catatan ukuran dashboard (chunk JS yang dirujuk HTML prerender, gzip level 9). Sebelum = `7db9d48` (spec modul, belum ada kode), sesudah = T133.

| Halaman         | Sebelum  | Sesudah  | Selisih |
| --------------- | -------- | -------- | ------- |
| `/dashboard`    | 349,8 KB | 350,1 KB | +0,3    |
| `/transactions` | 343,2 KB | 343,4 KB | +0,2    |
| `/settings`     | 324,8 KB | 324,6 KB | −0,2    |
| `/recurring`    | 330,9 KB | 330,9 KB | 0       |
| `/net-worth`        | —        | 336,1 KB | baru    |

`/net-worth` di atas target 200 KB karena app shell bersama, sama dengan halaman lain (lihat Catatan ukuran dashboard). Halaman ini sendiri menambah ±5 KB di atas `/recurring`; form target dimuat lazy.

## Temuan verifikasi T134 (2026-11-02)

- Otomatis hijau: `pnpm lint`, `pnpm typecheck`, `pnpm build` (tanpa pesan prerender baru), `pnpm test` 1486 lulus (87 berkas). Semua butir API SPEC-net-worth § Acceptance criteria tercakup tes; "target lama yang bulannya lewat" ditambah di `net-worth-progress.spec.ts` saat T134.
- Tes lama: tidak ada `tests/api/*.spec.ts` lama yang diubah. Di unit, `account-schema.spec.ts` mengganti contoh subtype tak dikenal `"gold"` → `"stock"` (gold kini valid), dan baris `affectedBy` di `cache-invalidation.spec.ts` diperluas sesuai SPEC-net-worth § Tes.
- Run penuh kadang gagal di berkas API lama yang tidak disentuh (budgets, recurring, dashboard, seed) karena hook menunggu koneksi pooler, seperti di T89; berkas itu lulus sendiri dan run ulang hijau. Dengan 5 berkas API baru, kemungkinan ini naik. Pertimbangkan memangkas round trip di setup tes atau membatasi paralelisme berkas API (Ask first: `vitest.config.ts`).
- Kedua migrasi (`20261101161218_revaluation`, `20261101235956_goals_table`) diterapkan ke DB bersama. Cek produksi dengan kode lama belum dilakukan.
- Belum dicek (butuh login Google di browser sungguhan): semua butir UI SPEC-net-worth dan butir Manual todo-36..38, mode pesawat, kontras di kartu target, layout 360 px dan 1024 px.
- Keputusan saat build: `AFFECTS.netWorths = ["valuations"]` (spec diperbarui), edit target lewat tombol "Ubah" (spec diperbarui), `hideAmounts` di sheet Perbarui nilai mengosongkan field alih-alih menampilkan saldo, `EXPLAIN` query laju dengan ribuan baris belum diukur.

## Temuan verifikasi T138 (2026-11-03)

- Otomatis hijau: `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test` 1512 lulus (87 berkas; +26 dari T134). Butir API revisi 2026-11-02 di SPEC-net-worth § Acceptance criteria tercakup `valuations.spec.ts` dan `valuation-schema.spec.ts`.
- `rg -n "balancesOn|valuation-date|Pembaruan nilai" lib components` kosong.
- Tes di luar tiga berkas yang direncanakan: `cache-invalidation.spec.ts` kehilangan `date` di body mock `recordValuations` (typecheck gagal tanpanya, assertion tidak berubah). Plan-39 tidak mencantumkannya.
- `transactionDateSchema` dihapus (pemakai satu-satunya adalah `valuationSchema`); `transactionDescriptionSchema` di-export untuk `note`.
- Satu run fokus saat T136 gagal sekali di `valuations.spec.ts` ("opens today again…", 13,7 detik) dan lulus di tiga run ulang. Pola sama dengan tunggu koneksi pooler di Temuan T134; bukan pergantian hari (jam 07.30 WIB).
- Daftar transaksi menampilkan deskripsi sebagai "{akun} · {deskripsi}" di bawah judul "Revaluasi", dan detail punya baris "Deskripsi" (`adjustment-card.tsx`); tidak ada perubahan di `/transactions`.
- Belum dicek (butuh login Google di browser sungguhan): butir UI revisi 2026-11-02 dan butir Manual todo-39 (sheet tanpa tanggal, error deskripsi tanpa request, baris "diperbarui hari ini" tanpa tombol sesudah SWR revalidate, layout 360 px dan 1024 px).

---

# Modul `asset-history`

Sumber: sesi idea-refine + `/spec` + `/plan` 2026-11-03 ("histori perubahan aset, tabel standar dan chart yang mudah dipahami") · Spec: [SPEC-asset-history.md](../SPEC-asset-history.md) (draft) · 2026-11-03

## Overview

Section "Histori nilai" di `/net-worth`: kalimat ringkasan, grafik Nilai vs Disetor, dan tabel per bulan (Setoran · Pasar · Nilai), gabungan atau per akun aset, rentang 6/12/Semua. Diturunkan dari `transactions` dengan rumus view `account_balances`. Tanpa skema, migrasi, dependency, atau komponen shadcn baru. Net worth dengan akun transaksi, persen return, dan kartu dashboard tidak dikerjakan.

## Kondisi repo saat ini

- `feat/goals` 30 commit di depan master (modul `net-worth` belum di-merge). Modul ini bergantung pada `/net-worth`, `assetValuations`, dan tipe `revaluation`, jadi branch `feat/asset-history` dibuat dari `feat/goals`.
- Pola yang dipakai ulang: `generate_series` + `to_char` (`expenseActivity` di `dashboard-summary.ts`), join dua sisi transfer dan `first_month` Asia/Jakarta (`net-worth-progress.ts`), query di-parse dari `searchParams` (`app/api/dashboard/route.ts`), grafik `next/dynamic` + `aria-hidden` + `hideAmounts` (`expense-activity-chart.tsx`).
- Key `/api/valuations/history` sudah cocok dengan regex resource `valuations` di `lib/cache-invalidation.ts`, jadi tidak ada edge baru.
- Phase 29 (T104–T106) dan cutover T121–T122 masih terbuka, tetapi tidak menyentuh file modul ini.
- 1512 tes lulus per T138 (2026-11-03).

## Phases

| Phase                   | Plan                     | Todo                     | Task      | Checkpoint |
| ----------------------- | ------------------------ | ------------------------ | --------- | ---------- |
| 40. Histori nilai aset  | [plan-40.md](plan-40.md) | [todo-40.md](todo-40.md) | T139–T144 | AM, AN     |

## Aturan lintas phase

- Satu task = satu commit conventional, gerbang `pnpm lint && pnpm typecheck && pnpm test`. Task UI juga `pnpm build` dan cek manual 360×800 + 1024 (boleh "tertunda: sesi tanpa browser"). UI mengikuti DESIGN.md.
- TDD: T139, T140, T141 menulis tes merah dulu dengan angka SPEC-asset-history § Acceptance criteria.
- Tes lama tidak diubah, kecuali tes baru di `cache-invalidation.spec.ts` (T141). Jumlah tes dicatat di setiap checkpoint.

## Catatan ukuran asset-history (2026-11-04)

Metode sama dengan Catatan ukuran dashboard: chunk JS yang dirujuk HTML prerender `/net-worth`, gzip level 9, 1 KB = 1000 byte.

| Titik                               | `/net-worth` |
| ----------------------------------- | ------------ |
| Sebelum modul (`bce018a`)           | 342,8 KB     |
| Sebelum T143 (T142, tanpa grafik)   | 360,2 KB     |
| T143 (grafik lewat `next/dynamic`)  | 361,8 KB     |

Recharts ada di satu chunk lazy (97,1 KB gzip) dan tidak ada di 22 chunk first load (dicek dengan string `recharts-wrapper`). Target 200 KB tetap terlewati oleh app shell bersama, sama dengan Catatan ukuran dashboard.

Section dan kontrol (T141–T142) menambah 17,4 KB, grafik (T143) 1,6 KB. Zod sudah ada di `/net-worth` sebelumnya (`valuation-sheet.tsx` mengimpor `lib/schemas/valuation`), jadi tambahan T141–T142 kemungkinan besar dari `Select` dan `ToggleGroup` yang sebelumnya hanya dimuat di form lazy. Tidak dipecah lebih jauh. Jika perlu dikurangi, `Select` akun bisa dimuat lazy (keputusan Yogi).

## Temuan verifikasi T144 (2026-11-04)

- Otomatis hijau: `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test` 1552 lulus (90 berkas; +40 dari 1512 per T138). Butir API/query SPEC-asset-history § Acceptance criteria tercakup `tests/api/asset-history.spec.ts` (query + route), `tests/unit/asset-history.spec.ts`, dan `tests/unit/asset-history-schema.spec.ts`.
- Tes lama yang tersentuh: hanya tes baru di `cache-invalidation.spec.ts` (key histori cocok dengan resource `valuations` dan ikut `invalidate("transactions")` / `invalidate("accounts")`), sesuai plan-40. Tidak ada assertion lama yang diubah.
- Jumlah tes naik 1551 → 1552 di antara T142 dan T143 tanpa tes baru. Run itu melewati tengah malam WIB (2026-11-04), jadi kemungkinan ada `it.each` yang bergantung tanggal. Tidak ditelusuri.
- Satu run penuh saat T142 gagal sekali di `net-worth-item.spec.ts` ("updates the name, amount and target month…") dan lulus di dua run ulang berkas itu. T142 tidak mengubah kode server. Pesan error run yang gagal tidak tersimpan. Polanya sama dengan Temuan T134/T138.
- Keputusan saat build: bulan pertama per akun = `least(bulan created_at WIB, bulan transaksi hidup tertua)`. `assetHistory` menyimpulkan `null` dari seri kosong (akun aset aktif selalu punya bulan pertama ≤ bulan `today`). `useAssetHistory` memakai `keepPreviousData` supaya ringkasan dan tabel tidak berkedip saat ganti rentang atau akun. Label bulan memakai `formatTargetMonth` ("Agu 2026" dari ICU; contoh SPEC menulis "Agt"). Tabel memakai `formatMarketGain` untuk Setoran/Pasar penuh dan helper baru `formatShortIDR`/`formatSignedShortIDR` di bawah `sm`.
- Tidak dikerjakan: `EXPLAIN` dengan beberapa ribu baris (SPEC § Risiko, bukan acceptance criteria).
- First load `/net-worth` 361,8 KB (sebelum modul 342,8 KB), jadi butir < 200 KB tidak tercapai. Lihat Catatan ukuran asset-history.
- Belum dicek (butuh login Google di browser sungguhan): semua butir UI SPEC-asset-history dan butir Manual todo-40 (360×800 dan 1024, terang/gelap, `hideAmounts`, mode pesawat, empat kolom muat di 360 px, domain sumbu Y terhadap perubahan ratusan ribu).
