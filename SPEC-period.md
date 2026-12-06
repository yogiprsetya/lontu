# Spec module: `period`

Status: draft · 2026-12-04 · @Yogi
Bergantung pada: `foundation` (`users`), `accounts-categories` · Dipakai oleh: `transactions`, `budgets`, `dashboard`, `recurring`, `net-worth`, `asset-history` · Indeks: [SPEC.md](SPEC.md)

## Objective

Pemilik mengatur **tanggal awal siklus** keuangan sekali di Settings; siklus bulanan tidak lagi selalu dimulai tanggal 1. Contoh: siklus 25 → "Des 2026" berarti 25 Des 2026 sampai 24 Jan 2027, sehingga gaji akhir bulan dan pengeluaran sesudahnya jatuh di periode yang sama.

Modul ini pemilik **definisi periode siklus**: satu fungsi murni `lib/period.ts` yang mengubah `(periode, tanggal awal siklus)` menjadi rentang tanggal, dan satu titik penyimpanan `users.cycle_start_day`. Modul lain tidak lagi menghitung batas bulan sendiri.

Di luar cakupan: siklus mingguan atau tahunan selain "12 siklus dari Januari", beberapa siklus aktif sekaligus, riwayat perubahan tanggal awal, siklus per akun atau per budget, tanggal awal berbeda untuk budget dan dashboard, penanganan gaji yang bukan bulanan (lihat `recurring`).

## Keputusan

1. **Satu angka per user: `cycle_start_day` 1..31, default 1.** Disimpan di `users` (bukan per akun/budget), diubah di Settings → Keuangan lewat `PATCH /api/me`. Default 1 berarti semua perilaku lama tetap berlaku tanpa perubahan data.
2. **Label bulan = bulan tempat siklus dimulai.** Siklus berlabel `YYYY-MM` mulai di tanggal `cycle_start_day` bulan itu dan berakhir satu hari sebelum tanggal itu di bulan berikutnya. Contoh `cycle_start_day = 25`: `2026-12` = 2026-12-25..2027-01-24. Ini pilihan pemilik (2026-12-04) supaya gaji akhir November masuk ke label Desember.
3. **Tanggal awal dibatasi hari terakhir bulan.** `cycle_start_day = 31` di Februari mulai tanggal 28/29, jadi siklus tetap bersambung tanpa celah atau tumpang tindih: `to = from siklus berikutnya − 1 hari`, selalu. Aturan ini sama dengan `clampDay` yang sudah dipakai `recurring`.
4. **Periode tahun = 12 siklus berlabel Januari..Desember tahun itu.** `2026` = `siklus(2026-01)` sampai satu hari sebelum `siklus(2027-01)`. Dengan `cycle_start_day = 1` hasilnya identik dengan tahun kalender, jadi tidak ada perubahan perilaku untuk default.
5. **Dihitung ulang surut, tanpa snapshot.** Rentang selalu diturunkan dari nilai `cycle_start_day` saat query. Mengubah tanggal awal mengubah laporan bulan-bulan lalu juga (diputuskan pemilik 2026-12-04, menerima angka historis bergeser). Karena itu tidak ada tabel riwayat siklus dan tidak ada migrasi data.
6. **Periode berjalan ditentukan siklus, bukan tanggal kalender.** `periodOfDate(today, day)`: bila `today` ≥ tanggal awal di bulan ini → label bulan ini, selain itu label bulan sebelumnya. Tulisan budget dan validasi "maksimal bulan berjalan" memakai label ini, bukan `today.slice(0, 7)`.
7. **Client mengirim `from`/`to`, server tidak perlu tahu tanggal awal untuk transaksi.** Kontrak `/api/transactions*`, `/api/transactions/export`, dan `/api/transactions/totals` tidak berubah. Label → rentang dikonversi di client dari `useProfile().cycleStartDay` sebelum menyusun query. Endpoint agregat yang menerima `period` (dashboard, budget usage, asset history, net worth) membaca `cycle_start_day` user dari DB, karena query-nya berjalan di server.
8. **Period-to-date memakai offset hari dari awal siklus.** Pembanding periode lalu dipotong pada offset `daysBetween(siklus.from, today)` hari dari awal siklus sebelumnya, dibatasi `to` siklus itu (pengganti aturan "tanggal sama di bulan lalu" yang sekarang). Dengan `cycle_start_day = 1` hasilnya sama seperti perilaku lama untuk bulan dengan panjang berbeda.
9. **Bucket grafik mengikuti siklus.** Activity dashboard mode bulan tetap satu bucket per hari. Mode tahun menjadi 12 bucket per label siklus (bukan per bulan kalender). Histori aset memakai label siklus, sehingga satu titik = satu siklus.
10. **Rentang tetap dibatasi 2000.** Siklus ditolak bila label < `2000-01`; siklus pertama 2000-01 boleh mulai Desember 1999 hanya untuk pembanding (sama dengan `previousPeriod` sekarang).
11. **Ganti tanggal awal = cache penuh.** Setelah `PATCH /api/me` sukses, client meng-invalidate `transactions`, `budgets`, `dashboard`, `netWorths`, `valuations`, plus key profil. Dashboard, budget, dan net worth membaca `cycle_start_day` dari server; transaksi dari `useProfile()`.
12. **Recurring memakai siklus untuk batas gajian.** `paydayForecast` menerima `cycleStartDay`; tanggal gajian = awal siklus berikutnya (`cycleStart` berikutnya, atau hari ini bila hari ini awal siklus). Aturan gajian (`is_payday`) tetap ada dan tetap satu per user, tetapi hanya dipakai untuk menandai transaksi income; jadwal proyeksi mengikuti siklus. Status `no_payday` tidak lagi muncul: kartu gajian selalu punya siklus. Aturan gajian yang jatuh tempo tetap memakai status `payday_due`.

## Perubahan skema

Satu kolom aditif, tanpa backfill (default 1 = perilaku sekarang).

| Tabel   | Kolom             | Tipe & constraint                                     |
| ------- | ----------------- | ----------------------------------------------------- |
| `users` | `cycle_start_day` | `smallint not null default 1 check 1..31`             |

Migrasi adalah **tambah kolom**, bukan ubah/hapus, jadi aman untuk DB bersama tes dan produksi.

```ts
// db/schema.ts
cycleStartDay: smallint("cycle_start_day").notNull().default(1),
// + check("users_cycle_start_day_check", sql`${t.cycleStartDay} between 1 and 31`) di definisi tabel
```

## Kontrak API

### `GET/PATCH /api/me`

`profileColumns` dan respons menambah `cycleStartDay: number` (1..31). `profileSchema` menambah:

```ts
cycleStartDay: z.int("Tanggal awal tidak valid").min(1, "Minimal tanggal 1").max(31, "Maksimal tanggal 31"),
```

Route dan format error tidak berubah. `PATCH` tetap `.partial()`, jadi profil lain bisa diubah tanpa mengirim field ini.

### Route agregat

Tidak ada parameter baru dari client. Route berikut membaca `cycle_start_day` user lalu meneruskannya ke query:

| Route                     | Perubahan                                       |
| ------------------------- | ----------------------------------------------- |
| `GET /api/dashboard`      | `dashboardSummary(..., { today, cycleStartDay })` |
| `GET /api/budgets/usage`  | `budgetUsage(userId, period, cycleStartDay)`      |
| `GET /api/net-worth`      | `netWorthProgress(..., { today, cycleStartDay })` |
| `GET /api/valuations/history` | `assetHistory(..., { today, cycleStartDay })` |
| `GET /api/transactions*`  | **tidak berubah** (tetap `from`/`to`)              |

Validasi "periode maksimal bulan berjalan" untuk `/api/budgets/usage` dan `/api/dashboard` berpindah dari `today.slice(0, 7)` ke `periodOfDate(today, cycleStartDay)`. Zod hanya memeriksa format; batas periode dicek di route setelah `cycle_start_day` dibaca, dengan 400 `VALIDATION_ERROR` di `fields.period` seperti sekarang.

## Fungsi murni (`lib/period.ts`)

```ts
export const DEFAULT_CYCLE_START_DAY = 1;

/** Awal siklus `month` (`YYYY-MM`) sebagai `YYYY-MM-DD`, dibatasi hari terakhir bulan. */
export function cycleStart(month: MonthPeriod, day: number): string;

/** Awal siklus berikutnya, dan sehari sebelumnya sebagai akhir siklus ini. */
export function nextCycleStart(month: MonthPeriod, day: number): string;

/** Rentang siklus satu label bulan. */
export function cycleMonthRange(month: MonthPeriod, day: number): { from: string; to: string };

/** Rentang satu label `YYYY-MM` atau `YYYY` (12 siklus), `all` = tanpa batas. */
export function cycleRange(period: Period, day: number): { from?: string; to?: string };

/** Label siklus yang memuat `date` (`YYYY-MM-DD`). Pengganti `date.slice(0, 7)`. */
export function periodOfDate(date: string, day: number): MonthPeriod;

/** Apakah label ini siklus berjalan atau sudah lewat; label masa depan ditolak. */
export function isPastOrCurrentCycle(period: Period, today: string, day: number): boolean;
```

`periodToRange`, `monthRange`, `dashboardRanges`, dan `parsePeriod` tetap ada; pemanggil yang belum butuh siklus memakai `cycleRange(period, 1)` atau meneruskan `day` yang dibaca dari profil. Tidak boleh ada perhitungan batas bulan baru di luar `lib/period.ts`.

## Dampak per modul

| Modul           | Perubahan                                                                                                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `foundation`    | Kolom + `profileSchema`/`profileColumns` + `Profile` type + baris Settings "Tanggal awal siklus" (sheet berisi select 1..31 dan pratinjau rentang siklus berjalan) + invalidasi cache      |
| `transactions`  | `parseFilters(params, today, cycleStartDay)` dan `filtersToSearchParams(filters, cycleStartDay)`; `PeriodStepper` menerima `cycleStartDay` untuk label; nama file ekspor tetap dari rentang |
| `budgets`       | `currentPeriod()` = `periodOfDate(today, cycleStartDay)`; `budgetUsage` memakai `cycleMonthRange`; `MonthStepper` memakai label siklus                                                      |
| `dashboard`     | `dashboardRanges(period, today, cycleStartDay)` (period-to-date berbasis offset); bucket tahun = 12 siklus; grafik harian tetap                                                            |
| `recurring`     | `paydayForecast({ …, cycleStartDay })`; batas proyeksi = awal siklus berikutnya; aturan gajian baru memakai `cycle_start_day` sebagai `day_of_month` awal                                         |
| `net-worth`     | `flows` dan jendela 3 bulan memakai label siklus; validasi `targetMonth` `≥ periodOfDate(today, cycleStartDay)`                                                                              |
| `asset-history` | Seri bulan memakai label siklus (bucket = siklus), bukan `to_char(date, 'YYYY-MM')`                                                                                                        |

Label tiap siklus ditampilkan sebagai `formatPeriodLabel(period)` dengan sublabel rentang (`25 Des – 24 Jan`) di stepper dashboard, budget, dan daftar transaksi, supaya arti label tidak ambigu.

## Acceptance criteria

- [ ] `cycle_start_day = 1` menghasilkan angka identik dengan versi sekarang di semua halaman (regresi nol).
- [ ] `cycle_start_day = 25`: transaksi tanggal 24 Nov masuk `2026-11`, tanggal 25 Nov masuk `2026-12`; dashboard, budget, total daftar, dan ekspor CSV melihat himpunan baris yang sama.
- [ ] `cycle_start_day = 31`: Februari mulai tanggal 28/29 (tahun kabisat 29), Maret mulai 31, tanpa celah atau tumpang tindih antar siklus.
- [ ] Periode tahun dengan `cycle_start_day = 25` = 2026-01-25..2027-01-24.
- [ ] `PATCH /api/me { cycleStartDay: 0 | 32 | 1.5 }` → 400 dengan `fields.cycleStartDay`.
- [ ] Mengubah tanggal awal lalu kembali ke dashboard membuat angka bulan berjalan, budget usage, dan histori aset ikut berubah tanpa reload penuh.
- [ ] Kartu gajian menampilkan siklus berakhir di awal siklus berikutnya; aturan gajian yang jatuh tempo tetap memblokir proyeksi.
- [ ] Tes isolasi user tetap ada: `cycle_start_day` user B tidak memengaruhi query user A.
- [ ] `pnpm lint && pnpm typecheck && pnpm test` hijau.

## Risiko

| Risiko                                                                 | Dampak | Mitigasi                                                                                                    |
| ---------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| Cache lama menampilkan rentang kalender setelah tanggal awal diubah    | Sedang | Invalidasi `transactions`, `budgets`, `dashboard`, `netWorths`, `valuations` + profil pada sukses `PATCH`    |
| Dua tempat menghitung batas bulan (server dan client) jadi tidak sama  | Tinggi | Hanya `lib/period.ts` yang boleh menghitung; label → rentang di client, `period` → rentang di server        |
| Bulan pendek membuat siklus tumpang tindih                             | Tinggi | `to` selalu `nextCycleStart − 1 hari`; dites di Feb 2026 (28), Feb 2028 (29), Jan/Mar dengan day 31          |
| Klausa "siklus yang memuat tanggal" untuk agregat SQL berbeda dari TS  | Tinggi | Satu fragmen SQL di `lib/server/cycle.ts` yang dites terhadap hasil `periodOfDate` pada kasus batas          |
| Angka historis bergeser setelah perubahan (keputusan #5)               | Rendah | Diterima pemilik; disebut di UI Settings ("laporan bulan lalu ikut dihitung ulang")                         |

## Open questions

1. Preset tanggal cepat (1, 25, 28, gajian) vs select 1..31 penuh — usulan: number input + tombol 1/25/28.
2. Perlu menampilkan rentang siklus di setiap baris tanggal daftar transaksi, atau cukup di stepper? Usulan: cukup di stepper.
3. Ekspor CSV saat siklus ≠ 1: nama file memakai rentang (`lontu-transaksi-2026-12-25_2027-01-24.csv`) atau tetap label (`...-2026-12.csv`)? Usulan: label, dengan `period` ditambahkan ke query ekspor sebagai parameter opsional tervalidasi.
