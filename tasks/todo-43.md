# Todo phase 43: Rentang tanggal bebas transaksi

Plan: [plan-43.md](plan-43.md) · Spec: [SPEC-transaction-date-range.md](../SPEC-transaction-date-range.md)

Gerbang tiap task: tes terfokus terlebih dahulu, lalu `pnpm lint && pnpm typecheck && pnpm test`; task UI juga `pnpm build` dan cek manual 360×800 + 1024. Tidak ada commit yang dibuat dalam fase perencanaan ini.

---

### T153: Kontrak filter range dan URL

**Description:** Perluas `ListFilters` dan fungsi parsing/serialisasi agar mengenali `dateMode=range`, tanggal opsional yang valid, sambil mempertahankan parsing URL periode lama dan periode terakhir. Kembangkan tes unit sebelum implementasi.

**Acceptance criteria:**

- [ ] URL tanpa `dateMode=range` menghasilkan filter periode lama seperti sebelumnya.
- [ ] Mode range dapat memuat `from`, `to`, atau keduanya; URL round-trip mempertahankan `period` dan filter lainnya.
- [ ] Batas valid yang dikirim ke API/SWR bersifat inklusif dan urutan params stabil; `filtersToSearchParams` tidak mengubah kontrak API.
- [ ] Range dengan tanggal invalid, di luar batas domain, atau `from > to` tidak menghasilkan batas aktif yang salah; parsing/representasi error sesuai delta spec.
- [ ] Fungsi count/reset/normalize/export filename/exportHref mempertahankan filter range dengan perilaku yang konsisten.

**Verification:**

- [ ] Tes merah lalu hijau: `pnpm vitest run tests/unit/transaction-filters.spec.ts`.
- [ ] `pnpm lint && pnpm typecheck`.

**Dependencies:** None.

**Files likely touched:**
- `lib/transaction-filters.ts`
- `tests/unit/transaction-filters.spec.ts`

**Estimated scope:** M.

---

### Checkpoint: Kontrak filter

- [ ] Tes filter terfokus hijau dan semua URL lama tetap kompatibel.
- [ ] Review kontrak URL/API hasil T153 sebelum integrasi UI.

---

### T154: UI mode rentang tanggal

**Description:** Tambahkan tindakan sekunder untuk masuk ke mode rentang pada `TransactionsView`, input tanggal native dan validasi inline; stepper hanya ditampilkan pada mode periode. Transisi kembali mempertahankan periode dan filter lain, memakai `router.replace`, dan menghapus parameter range.

**Acceptance criteria:**

- [x] Tanpa parameter range, tampilan/default periode siklus tidak berubah.
- [x] Pengguna dapat membuka mode range, mengatur kedua tanggal atau rentang parsial, dan melihat validasi bila tanggal tidak valid/terbalik.
- [x] Mode/tanggal pulih dari URL setelah reload; kembali ke mode periode mempertahankan periode terakhir serta filter lain.
- [x] Kontrol range sekunder, berlabel, aksesibel, dan layak di 360 px; input tanggal native 16 px serta target interaktif ≥44 px.

**Verification:**

- [x] Tes unit untuk helper transisi/parser UI jika logika diekstrak.
- [x] `pnpm vitest run tests/unit/transaction-filters.spec.ts`, `pnpm lint`, `pnpm typecheck`, dan `pnpm test` lulus (1.728 tes).
- [ ] `pnpm build`: compile dan prerender lulus, tetapi proses dihentikan oleh SecurityFatalError karena versi Next.js rentan.
- [ ] Cek manual 360×800 dan 1024: belum dilakukan.

**Dependencies:** T153.

**Files likely touched:**
- `components/transactions/transactions-view.tsx`
- Komponen transaksi baru atau komponen tanggal yang terkait bila diperlukan.
- `tests/unit/transaction-filters.spec.ts` atau tes unit UI-state/helper.

**Estimated scope:** M.

---

### T155: Propagasi list, totals, export, dan regresi

**Description:** Verifikasi serta lengkapi propagasi range yang sama ke query SWR daftar/totals dan tautan CSV; pastikan kombinasi filter dan perubahan range memulai ulang paginasi.

**Acceptance criteria:**

- [x] Daftar dan totals memakai batas tanggal inklusif yang sama setelah mode range aktif.
- [x] CSV export membawa batas range dan filter type/account/category yang sama, tanpa cursor/limit.
- [x] Mengubah range menghasilkan key halaman pertama baru tanpa cursor; paginasi terikat pada key filter baru.
- [x] Halaman `/expenses` terkunci tipe expense tetap menghormati range karena serializer bersama mempertahankan `type`; tidak ada perubahan kontrak endpoint.
- [x] Tidak ada perubahan schema DB, migrasi, atau dependency.

**Verification:**

- [x] `pnpm vitest run tests/unit/use-transactions.spec.ts tests/unit/transaction-filters.spec.ts` lulus (80 tes).
- [x] `pnpm lint && pnpm typecheck && pnpm test && pnpm build` lulus; suite penuh 1.731 tes.
- [ ] Uji manual range di `/transactions` dan `/expenses`, termasuk ekspor CSV dan navigasi halaman berikutnya: belum dilakukan.

**Dependencies:** T153, T154.

**Files likely touched:**
- `hooks/use-transactions.ts` bila kontrak tipe/filter membutuhkan penyesuaian.
- `components/transactions/export-link.tsx` bila tipe tidak cukup mengalir lewat helper.
- `components/transactions/transactions-view.tsx` atau `tests/unit/transaction-filters.spec.ts` untuk verifikasi integrasi.

**Estimated scope:** M.

---

### Checkpoint: Selesai

- [ ] Semua acceptance criteria SPEC-transaction-date-range.md terpenuhi.
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm build` lulus.
- [ ] Cek manual 360×800 dan 1024 serta review akhir dengan Yogi.
