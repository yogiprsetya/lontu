# Tasks: Split Expense Transaction

Source: [SPEC-transaction-splitting.md](../SPEC-transaction-splitting.md) · [Plan](plan.md)

## Task 1: Server split expense atomik

**Description:** Tambahkan skema request split dan operasi API yang memeriksa pemilik/tipe/status transaksi asal, nominal, dan kategori spending aktif. Kurangi nominal asal serta insert transaksi expense baru dalam satu transaksi DB. Tulis tes API berbasis DB untuk jalur sukses dan kegagalan.

**Acceptance criteria:**
- [ ] Nominal split harus integer rupiah, `> 0`, dan `<` nominal asal.
- [ ] Hanya expense aktif milik user yang dapat di-split; kategori target harus aktif dan spending milik user.
- [ ] Baris baru mewarisi akun, tanggal, dan deskripsi; nilai kategori target diberikan request; nominal asal berkurang tepat sebesar nominal baru.
- [ ] Sum nominal asal + baru sama dengan nominal sebelum split.
- [ ] Kegagalan validasi/write membuat tidak ada perubahan parsial; user lain tidak dapat mengubah transaksi asal.
- [ ] Tes API meliputi expense asal berubah bersamaan/konflik bila strategi concurrency memerlukannya.

**Verification:**
- [ ] `pnpm vitest run tests/api/transactions-split.spec.ts` (sesuaikan nama file dengan konvensi test setelah ditinjau).
- [ ] `pnpm lint && pnpm typecheck`.

**Dependencies:** None.

**Files likely touched:** `lib/schemas/transaction.ts`, `lib/server/transactions.ts`, route API baru atau route detail, tes API terkait.

**Estimated scope:** Medium (4–5 file).

## Checkpoint: Server
- [ ] Tes API split hijau, termasuk atomicity dan isolasi user.
- [ ] Lint/typecheck hijau.
- [ ] Review kontrak dan strategi concurrency.

## Task 2: UI split expense

**Description:** Tambahkan aksi split hanya pada editor expense, form untuk nominal dan kategori transaksi baru (default kategori asal), dan panggilan hook API. Tampilkan loading/error; setelah sukses beri konfirmasi dan kembali ke daftar, dengan invalidasi cache.

**Acceptance criteria:**
- [ ] Tombol/aksi hanya tampil pada editor expense; tidak tampil pada tipe lain.
- [ ] Kategori default berasal dari expense asal, dapat diganti, dan kategori sama diperbolehkan.
- [ ] Validasi client menolak nominal nol/negatif maupun nominal yang sama/lebih besar dari nominal asal; validasi server tetap menjadi otoritas.
- [ ] Akun, tanggal, deskripsi diwariskan tanpa dapat berubah melalui form split.
- [ ] Submit sukses menampilkan dua transaksi dengan jumlah yang sama seperti sebelumnya; transaksi list/totals ter-revalidate.
- [ ] Error server tetap di form dan tidak menghilangkan input; kontrol dapat digunakan keyboard dan target sentuh memenuhi standar proyek.

**Verification:**
- [ ] Tes unit untuk validasi/form-state atau hook sesuai pola yang ada.
- [ ] `pnpm vitest run <focused UI/unit specs>`.
- [ ] Manual pada 360×800 dan desktop: split sukses, nominal invalid, server error, dan cek jumlah total.

**Dependencies:** Task 1.

**Files likely touched:** `components/transactions/transaction-editor.tsx`, komponen form split baru, `hooks/use-transactions.ts`, tes unit UI/hook.

**Estimated scope:** Medium (4–5 file).

## Task 3: Verifikasi integrasi akhir

**Description:** Verifikasi rute aplikasi, revalidasi ringkasan, styling responsif, dan semua quality gate setelah alur server dan UI bergabung.

**Acceptance criteria:**
- [ ] `pnpm lint && pnpm typecheck && pnpm test` lulus.
- [ ] `pnpm build` lulus.
- [ ] Manual pada 360×800 dan desktop membuktikan split expense mempertahankan jumlah serta memperbarui daftar dan ringkasan.

**Verification:** Jalankan perintah di atas; dokumentasikan hasil manual pada PR/commit.

**Dependencies:** Task 1, Task 2.

**Files likely touched:** Tidak ada perubahan yang diharapkan; jika ditemukan bug, perbaiki di task terkait dan jalankan ulang verifikasi.

**Estimated scope:** Small (verifikasi).

## Checkpoint: Complete
- [ ] Semua acceptance criteria di `SPEC-transaction-splitting.md` terpenuhi.
- [ ] Semua tes dan build hijau.
- [ ] Review dengan pengguna sebelum merge.