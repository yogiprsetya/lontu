# Spec: Lontu, Pencatatan Keuangan Pribadi

Status: draft · 2026-10-20 · @Yogi
Sumber: "Spesifikasi Aplikasi Pencatatan Keuangan" (Oct 20, 2026), dengan keputusan yang direvisi di bagian [Keputusan terkunci](#keputusan-terkunci).

File ini berisi **capability map** (indeks modul) dan aturan yang berlaku untuk semua modul. Detail per modul ada di `SPEC-<module-id>.md`.

## Objective

Aplikasi PWA mobile-first untuk mencatat keuangan pribadi (referensi UI: Monsy): income, expense, saving, transfer antar akun, budget bulanan bernama (satu budget mencakup beberapa kategori), dashboard ringkasan, dan progres ke target net worth bernama.

- **Pengguna:** hanya pemilik (login Google dengan allowlist email). Model data tetap multi-user (`user_id` di setiap tabel), jadi membuka pendaftaran nanti tidak butuh migrasi data.
- **Sukses berarti:** mencatat transaksi dari ponsel cukup beberapa tap, saldo setiap akun selalu benar, budget yang hampir habis terlihat sebelum akhir bulan, dan data terakhir tetap bisa dilihat saat offline.

## Capability map

| Module id | Tanggung jawab | Bergantung pada |
|---|---|---|
| `foundation` | Auth.js Google + allowlist, skema Drizzle untuk 5 tabel + view + RLS deny-all, `withAuth`, format error, `money.ts`, app shell (bottom nav / sidebar, ResponsiveModal), SWRConfig, store Zustand, manifest | — |
| `accounts-categories` | CRUD akun & kategori, modal Manage Accounts / Manage Categories, seed kategori default, saldo dari view `account_balances`, halaman Settings | foundation |
| `transactions` | Form Income/Expense/Transfer, All Transactions (filter di URL, paginasi cursor, totals), halaman Expenses, edit/hapus + undo, export CSV, optimistic update | accounts-categories |
| `transaction-splitting` | Membagi satu expense menjadi dua expense dengan nominal total tetap | transactions |
| `budgets` | Budget bernama berversi (beberapa kategori, satu jenis Needs/Wants, berlaku sampai diubah), akhiri + urungkan, query `budgetUsage` | accounts-categories, transactions |
| `dashboard` | Query `dashboardSummary`, kartu + % vs periode lalu, Account Balance, grafik Expense Activity & donut, Budget Summary, memasang kotak Jatuh tempo & kartu gajian dari `recurring` | transactions, budgets, recurring |
| `pwa-offline` | Service worker Serwist, cache API di service worker, antrean transaksi offline, banner install & update | transactions |
| `recurring` | Aturan berulang bulanan (income/expense/menabung), aksi Catat/Lewati, proyeksi "bebas sampai gajian", halaman `/recurring`, komponen kotak Jatuh tempo & kartu gajian | accounts-categories, transactions |
| `net-worth` | Tipe transaksi `revaluation` + check-in nilai aset (`/api/valuations`), target bernama atas akun (`/api/net-worth`), query `netWorthProgress`, proyeksi `netWorthProjection`, halaman `/net-worth` | accounts-categories, transactions |
| `asset-history` | Histori nilai aset per bulan (setoran vs pasar) dari transaksi, `GET /api/valuations/history`, query `assetHistory`, section "Histori nilai" (ringkasan, grafik Nilai vs Disetor, tabel) di `/net-worth` | goals, transactions, accounts-categories |
| `period` | Tanggal awal siklus per user (`users.cycle_start_day`), rentang siklus di `lib/period.ts` (`cycleRange`, `periodOfDate`), dipakai semua laporan | foundation |

**Urutan build:** foundation → accounts-categories → transactions → budgets → dashboard → pwa-offline → recurring (Fase 2, ditambahkan 2026-10-27; `dashboard` hanya memasang komponennya) → net-worth (Fase 2, ditambahkan 2026-11-01) → asset-history (Fase 2, ditambahkan 2026-11-03) → period (Fase 2, ditambahkan 2026-12-04, menyentuh modul yang sudah ada)

Kontrak antar modul ditulis di spec modul penyedia. Contoh: bentuk respons `GET /api/accounts` ditulis di `SPEC-accounts-categories.md`.

## Keputusan terkunci

Keputusan ini menggantikan bagian dokumen sumber yang bertentangan.

1. **Auth: Auth.js (`next-auth` v5) dengan provider Google saja.** Tanpa Firebase. Session JWT di cookie. Callback `signIn` menolak email di luar `ALLOWED_EMAILS` dan meng-upsert baris `users`. `users.id` = Google `sub` (text).
2. **Database: Supabase hanya sebagai hosting Postgres, diakses lewat Drizzle** (`drizzle-orm` + `postgres`, `DATABASE_URL` memakai pooler transaction mode, `prepare: false`). Tanpa `supabase-js`, tanpa service role key. Semua tabel dan view Lontu ada di schema Postgres `lontu`, bukan `public`, supaya satu project Supabase bisa dipakai beberapa app pribadi (satu schema per app, diputuskan 2026-11-06). SQL mentah merujuk tabel lewat objek Drizzle (`${transactions}`), bukan nama polos, sehingga selalu ter-qualify `"lontu"."transactions"` tanpa bergantung pada `search_path`. Nama untuk hal lain yang khusus Lontu di level project memakai prefix `lontu_` (riwayat migrasi `drizzle.lontu_migrations`, role DB `lontu_app`).
3. **"RPC" menjadi fungsi query TypeScript** di `lib/server/queries/` (`transactionTotals`, `dashboardSummary`, `budgetUsage`) yang menjalankan SQL agregat lewat Drizzle. Agregasi tetap terjadi di database. Hanya view `account_balances` yang hidup di SQL (lewat migrasi).
4. **Keamanan data:** setiap query difilter `user_id` dari session. RLS diaktifkan di semua tabel tanpa policy (deny-all), sebagai pengaman jika kredensial anon/REST Supabase bocor. Role koneksi Drizzle adalah pemilik tabel, jadi tidak terkena RLS.
5. **Transfer digabung ke modul `transactions`:** tabel, daftar, dan cache SWR-nya sama.
6. **Deploy ke Vercel.** Satu project, environment Production + Preview.
7. Tetap dari dokumen sumber: semua data lewat API route (tanpa server action), shadcn/ui dengan Base UI, Recharts lewat shadcn chart, `react-hook-form` + Zod, SWR untuk data server, Zustand hanya untuk state UI, uang sebagai bigint rupiah (integer, tanpa float).
8. **7 tabel** (`users`, `accounts`, `categories`, `transactions`, `budgets`, `recurring_rules`, `net_worth`). MVP memakai 5 tabel. `recurring_rules` ditambahkan modul `recurring` (Fase 2), disetujui 2026-10-27. `net_worth` ditambahkan modul `net-worth` (Fase 2), bersama tipe transaksi `revaluation` (constraint + view), disetujui 2026-11-01, diganti nama dari `goals` 2026-11-05 ([SPEC-net-worth.md](SPEC-net-worth.md) § Perubahan skema). `budget` menggantikan `budgets` (budget bernama, disetujui 2026-10-31). Selama transisi keduanya ada, dan `budgets` di-drop saat cutover ([SPEC-budgets.md](SPEC-budgets.md) § Migrasi dan cutover). Modul `period` tidak menambah tabel: satu kolom `users.cycle_start_day`, default 1.
9. **Menabung = transfer ke akun aset (diputuskan 2026-11-08).** Tipe `saving` membuat uang keluar dari akun sumber tanpa masuk ke akun mana pun, jadi menu tambah tidak lagi menawarkannya. **Setoran** adalah transfer dari akun `transaction` ke akun `asset`: saldo aset bertambah, dan Saving di total/dashboard menghitungnya. Baris `saving` lama dibiarkan apa adanya: tetap mengurangi akun sumber, tetap bisa diedit dan dihapus, tetap terhitung Saving. API tetap menerima `type: saving` demi baris lama dan klien lama.
10. **Bulan keuangan = siklus, bukan bulan kalender (diputuskan 2026-12-04).** `users.cycle_start_day` 1..31 (default 1) mengatur tanggal awal siklus. Label `YYYY-MM` berarti siklus yang **mulai** di bulan itu. Semua batas periode diturunkan dari satu tempat, `lib/period.ts`; tidak ada modul yang menghitung awal/akhir bulan sendiri. Detail di [SPEC-period.md](SPEC-period.md).

## Tech stack

| Bagian | Pilihan | Versi (terpasang / target) |
|---|---|---|
| Framework | Next.js App Router, `cacheComponents: true`, `proxy.ts` (pengganti middleware) | 16.4.2 |
| UI | React 19, Tailwind v4, shadcn (style `base-vega`, `@base-ui/react`), lucide-react, `next-themes` (hanya untuk `components/ui/sonner.tsx` dari registry; app hanya punya tema terang) | 19.3.0 / tailwind 4 |
| Auth | `next-auth` v5 (Auth.js), Google provider | ditambahkan di foundation |
| DB | Supabase Postgres, `drizzle-orm` + `drizzle-kit`, `postgres` | 1.0.0-rc.4 / ^3.4.9 |
| Validasi & form | `zod` v4, `react-hook-form`, `@hookform/resolvers` | ditambahkan di foundation |
| Data client | `swr`, `zustand` | ditambahkan di foundation |
| Grafik | shadcn chart (Recharts) | modul dashboard |
| PWA | `@serwist/next`, `serwist`, `@serwist/cli` (dev), `idb-keyval` | modul pwa-offline |
| Test | Vitest, Playwright | Vitest di foundation; Playwright ditunda ke phase setelah foundation |
| Package manager | pnpm | 12.5.1 |

Drizzle 1.0 masih RC dan API-nya berbeda dari 0.x. Untuk Next.js 16, baca `node_modules/next/dist/docs/` sebelum memakai API apa pun (lihat `AGENTS.md`).

## Commands

```bash
pnpm dev                 # next dev
pnpm build               # next build
pnpm start               # next start
pnpm lint                # eslint
pnpm typecheck           # tsc --noEmit                     (ditambahkan di foundation)
pnpm test                # vitest run                        (ditambahkan di foundation)
pnpm test:watch          # vitest
pnpm test:e2e            # playwright test           (ditunda, belum ada)
pnpm db:generate         # drizzle-kit generate
pnpm db:migrate          # drizzle-kit migrate
pnpm db:studio           # drizzle-kit studio
```

Gerbang sebelum commit: `pnpm lint && pnpm typecheck && pnpm test`.

## Project structure

```
app/
  (auth)/login/page.tsx
  (app)/layout.tsx                 # shell: bottom nav (<lg), sidebar (≥lg)
  (app)/dashboard/page.tsx
  (app)/transactions/page.tsx      # All Transactions
  (app)/expenses/page.tsx
  (app)/budget/page.tsx
  (app)/add/[type]/page.tsx        # income | expense | transfer
  (app)/recurring/page.tsx         # aturan berulang (Fase 2)
  (app)/settings/page.tsx
  api/**/route.ts
  manifest.ts
components/
  ui/                              # shadcn, jangan diedit manual kecuali lewat CLI
  layout/                          # BottomNav, Sidebar, ResponsiveModal
  forms/                           # TransactionForm, TransferForm, BudgetForm
  modals/                          # ManageAccounts, ManageCategories, ArchivedItems
  dashboard/
db/
  schema.ts                        # tabel + view Drizzle
  index.ts                         # klien db, import 'server-only'
drizzle/                           # migrasi hasil drizzle-kit + SQL kustom (view, RLS)
lib/
  schemas/                         # Zod, dipakai client & server
  server/queries/                  # query agregat, import 'server-only'
  api/with-auth.ts, errors.ts
  auth.ts                          # konfigurasi Auth.js
  fetcher.ts                       # fetcher SWR + ApiError
  money.ts                         # format & parse IDR
  utils.ts
hooks/                             # useAccounts, useTransactions, ... (SWR)
stores/                            # Zustand: ui.ts
proxy.ts                           # redirect optimistik ke /login
tests/unit/                        # Vitest: schema, util, query builder
tests/api/                         # Vitest: route handler terhadap DB test
e2e/                               # Playwright
```

Transfer tidak punya halaman `(app)/transfer` sendiri. Transfer adalah `add/transfer`, dibuka dari tombol **+**.

## Code style

- TypeScript strict. Path alias `@/*`. Nama file kebab-case, komponen PascalCase, hook `useX`.
- Format string dan indentasi mengikuti file yang sudah ada (double quotes di file hasil create-next-app/shadcn). Jangan memformat ulang file yang tidak disentuh.
- Modul server diawali `import "server-only"`. Komponen client diawali `"use client"`.
- Zod v4: pakai `z.uuid()` dan `z.flattenError(err)` (`.flatten()` dan `z.string().uuid()` sudah deprecated).
- Uang: `number` integer di TypeScript (maks 1e12, masih aman di bawah 2^53), `bigint({ mode: "number" })` di Drizzle. Tanggal transaksi: string `YYYY-MM-DD` di API dan kolom `date` di DB. "Hari ini" dihitung di zona `Asia/Jakarta`.
- Komentar hanya untuk alasan yang tidak terlihat dari kode.

Bentuk route handler yang menjadi acuan:

```ts
// app/api/accounts/route.ts
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { accounts } from "@/db/schema";
import { withAuth } from "@/lib/api/with-auth";
import { badRequest, conflict } from "@/lib/api/errors";
import { accountSchema } from "@/lib/schemas/account";

export const GET = withAuth(async (_req, { userId }) => {
  const rows = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.userId, userId), isNull(accounts.archivedAt)));
  return Response.json(rows);
});

export const POST = withAuth(async (req, { userId }) => {
  const parsed = accountSchema.safeParse(await req.json());
  if (!parsed.success) return badRequest(parsed.error);

  const [row] = await db
    .insert(accounts)
    .values({ ...parsed.data, userId })
    .onConflictDoNothing()
    .returning();
  if (!row) return conflict("ACCOUNT_NAME_TAKEN", "Nama akun sudah dipakai");
  return Response.json(row, { status: 201 });
});
```

Format error seragam: `{ error: { code, message, fields? } }`. `fields` berasal dari `z.flattenError(err).fieldErrors` dan di client dipasang ke form lewat `setError`.

## Testing strategy

| Level | Tool | Lokasi | Cakupan |
|---|---|---|---|
| Unit | Vitest | `tests/unit/` | Schema Zod, `money.ts`, encode/decode cursor, URL ↔ filter, bucket periode, logika % vs periode lalu |
| API / query | Vitest + Postgres (Supabase) | `tests/api/` | Route handler dipanggil langsung (`GET(req)`), terhadap DB sungguhan. Wajib ada tes isolasi `user_id` (user B tidak bisa membaca/mengubah data user A) untuk setiap resource |
| E2E | Playwright (viewport 360×800 + desktop) | `e2e/` | Login → tambah akun → tambah expense → saldo & dashboard berubah; transfer; filter transaksi bertahan setelah refresh |
| NFR | Lighthouse CI, axe | CI | Target di bagian Success criteria |

- Logika baru ditulis dengan TDD (tes merah dulu). Bug diperbaiki dengan tes yang mereproduksinya lebih dulu.
- Tes API memakai Postgres Supabase sungguhan lewat `DATABASE_URL` (tanpa DBMS lokal), bukan mock. Setiap tes membuat user sendiri (`id` acak berawalan `test-`) dan menghapusnya setelah selesai (cascade), jadi data pemilik tidak tersentuh.
- Coverage bukan target angka. Yang wajib: setiap schema, setiap query agregat, dan setiap route punya tes kepemilikan.

## Boundaries

**Always**
- Filter setiap query dengan `userId` dari session. Cek kepemilikan akun/kategori yang direferensikan body request.
- Validasi ulang body/query dengan Zod di server, walau client sudah memvalidasi.
- Simpan dan hitung uang sebagai integer rupiah.
- Jalankan `pnpm lint && pnpm typecheck && pnpm test` sebelum commit. Pakai conventional commits.
- Baca panduan Next.js di `node_modules/next/dist/docs/` sebelum memakai API Next.
- Perbarui spec modul terkait lebih dulu jika keputusan berubah, baru kodenya.

**Ask first**
- Mengubah skema DB di luar yang tertulis di spec, atau menulis migrasi yang mengubah/menghapus kolom.
- Menambah dependency yang tidak tercantum di Tech stack.
- Mengubah capability map, alur auth, atau `next.config.ts` (mis. `cacheComponents`).
- Hard delete data pengguna. Default selalu soft delete atau arsip.

**Never**
- Commit `.env` atau secret apa pun. Mengekspos `DATABASE_URL` / `AUTH_SECRET` ke bundle client.
- Menyimpan uang sebagai float, atau melakukan agregasi ribuan baris di client.
- Menyalin data server (akun, kategori, transaksi) ke Zustand.
- Memakai server action untuk mutasi data.
- Menghapus, men-skip, atau melemahkan tes yang gagal demi build hijau.

## Success criteria (lintas modul)

Kriteria fungsional per fitur ada di setiap `SPEC-<module>.md`. Target non-fungsional:

| Metrik | Target | Cara ukur |
|---|---|---|
| Lighthouse Performance (mobile) | ≥ 90 | Lighthouse CI per PR |
| LCP | < 2,5 s di 4G | Vercel Speed Insights |
| INP | < 200 ms | Vercel Speed Insights |
| CLS | < 0,1 | Lighthouse |
| JS first load per halaman | < 200 KB gzip | `@next/bundle-analyzer` |
| PWA | Installable, data terakhir tampil di mode pesawat | Lighthouse + uji manual |
| Aksesibilitas | Lighthouse ≥ 95, kontras teks ≥ 4.5:1 | Lighthouse + axe |
| Mobile | Layout benar di lebar 360 px, target sentuh ≥ 44×44 px, input font 16 px | Playwright screenshot + review |

## Di luar MVP (Fase 2)

Scan struk (OCR) dan upload receipt, multi-currency, pendaftaran terbuka (tanpa allowlist). Transaksi berulang sedang dikerjakan sebagai modul `recurring` ([SPEC-recurring.md](SPEC-recurring.md)).

## Open questions

1. ~~DB untuk tes API~~ **Diputuskan:** Supabase lewat `DATABASE_URL`, tanpa DBMS lokal. Lihat Testing strategy.
2. ~~Login di E2E~~ **Ditunda:** E2E tidak dikerjakan di foundation. Usulan provider Credentials khusus tes (`E2E_AUTH=1`, bukan production) dibahas lagi saat E2E dijadwalkan.
3. ~~Saldo tidak cukup saat transfer/expense~~ **Diputuskan 2026-10-21:** peringatan non-blokir di form, server tidak menolak. Lihat [SPEC-transactions.md](SPEC-transactions.md).
4. ~~Biaya admin transfer~~ **Diputuskan 2026-10-21:** masuk MVP sebagai expense terpisah tanpa tautan ke transfer. **Saran 50/30/20** di Budget: diputuskan 2026-10-23 sebagai saran nominal otomatis per kategori, lalu **dihapus 2026-10-31** bersama model per kategori. Lihat [SPEC-budgets.md](SPEC-budgets.md).
5. ~~Halaman Expenses vs `/transactions?type=expense`~~ **Diputuskan 2026-10-21:** `/expenses` menjadi preset filter dari komponen daftar yang sama.
6. ~~Nama package~~ **Diputuskan:** `lontu`.
