# Spec Delta: Ringkasan Harian Transaksi

Status: approved  
Berlaku pada: [SPEC-transactions.md](SPEC-transactions.md)

## Objective

Bantu pengguna melihat total pemasukan dan pengeluaran untuk setiap tanggal secara sekilas, tanpa menghilangkan daftar transaksi harian yang sudah ada.

## Current Behavior

[Daftar transaksi](components/transactions/transaction-list.tsx) mengelompokkan baris transaksi berdasarkan tanggal dan menampilkan tanggal sebagai heading. Belum ada total pemasukan/pengeluaran per kelompok tanggal. `SPEC-transactions.md` menetapkan filter daftar di URL, paginasi cursor, serta transaksi yang diurutkan tanggal terbaru lebih dahulu.

## New Behavior

- Tambahkan ringkasan pemasukan dan pengeluaran pada setiap kelompok tanggal di daftar transaksi.
- Tanggal berada di sisi kiri dan ringkasan berada di sisi kanan dalam satu baris (`justify-between`).
- Daftar transaksi untuk tanggal tersebut tetap ditampilkan tepat di bawah ringkasan.
- Total per tanggal mencakup **semua transaksi yang cocok dengan filter aktif**, bukan hanya baris yang telah dimuat di halaman cursor saat ini.
- Pengelompokan, tanggal, pemasukan, dan pengeluaran mengikuti definisi transaksi serta filter yang sudah ada. Jangan menghitung transfer sebagai pemasukan/pengeluaran; biaya admin yang tersimpan sebagai expense dihitung sebagai pengeluaran.
- Ringkasan mengikuti filter aktif (misalnya tipe, akun, kategori, dan rentang tanggal), tanpa mengubah filter, URL, cursor, urutan, paginasi, atau perilaku transaksi yang ada.
- Perubahan hanya menambahkan ringkasan harian. Jangan mengubah komponen UI, layout, atau alur lain di luar yang diperlukan untuk tambahan ini.

## Success Criteria

- [ ] Setiap tanggal yang tampil memiliki ringkasan total pemasukan dan pengeluaran di baris tanggal yang sama; tanggal di kiri dan ringkasan di kanan.
- [ ] Nilai dihitung dari seluruh transaksi pada tanggal itu yang memenuhi filter aktif, termasuk transaksi yang belum dimuat melalui paginasi.
- [ ] Nilai nol ditampilkan dengan konsisten untuk tipe transaksi yang tidak ada pada tanggal tersebut.
- [ ] Transaksi untuk setiap tanggal tetap tampil di bawah ringkasannya tanpa perubahan terhadap perilaku daftar yang sudah ada.
- [ ] Filter daftar yang ada diterapkan sama pada baris transaksi dan ringkasan tanggal; mengubah filter maupun memuat halaman berikutnya tidak menghasilkan total yang tidak konsisten.
- [ ] Format tanggal dan nominal mengikuti utilitas serta gaya visual aplikasi yang sudah ada.
- [ ] Pada lebar 360 px, ringkasan dapat dibaca tanpa overflow dan tidak mengurangi target sentuh yang sudah ada.
- [ ] Tidak ada perubahan pada kontrak mutasi/API transaksi, skema database, migrasi, dependency, atau bagian UI selain penambahan ringkasan.

## Boundaries

Mewarisi seluruh aturan dari [SPEC-transactions.md](SPEC-transactions.md), [SPEC.md](SPEC.md), dan `AGENTS.md`. Delta khusus:

- **Always:** agregasi harus mencakup seluruh himpunan hasil sesuai filter, bukan hanya data client-side yang sudah dimuat; gunakan batas pemilik dan filter server yang sama seperti daftar transaksi; ikuti `DESIGN.md`, format Rupiah integer, serta aturan mobile/accessibility proyek; pertahankan daftar dan perilakunya.
- **Ask first:** perubahan kontrak API publik, perubahan schema/migrasi, perubahan filter atau semantik total transaksi yang sudah ditetapkan, atau dependency baru.
- **Never:** mengubah ringkasan menjadi pengganti daftar transaksi; menghitung total hanya dari halaman cursor yang sedang dimuat; mengubah perilaku lain sebagai bagian dari delta ini.

## Inherited Project Context

- **Stack:** Next.js App Router, React, TypeScript strict, Tailwind v4, SWR, Drizzle, Vitest; gunakan versi terpasang dan konvensi proyek.
- **Commands:** `pnpm lint`, `pnpm typecheck`, `pnpm test`; tes terfokus dapat dijalankan dengan `pnpm exec vitest run <path>`.
- **Project structure:** daftar transaksi di `components/transactions/`, query dan format di `lib/`, hook data di `hooks/`, endpoint di `app/api/transactions/`, tes di `tests/`.
- **Code style:** file kebab-case, komponen PascalCase, Prettier sebagai formatter. Semua query memfilter `user_id`; tidak ada agregasi seluruh transaksi pada client.
- **Testing:** Vitest; tes unit untuk logika pengelompokan/agregasi yang relevan dan tes API/query sesuai pola proyek. Jalankan `pnpm lint`, `pnpm typecheck`, dan tes relevan.

## Out of Scope (Deferred)

- Mengubah grafik aktivitas dashboard — bukan kebutuhan daftar transaksi.
- Menambah saldo bersih atau perbandingan dengan hari sebelumnya — tidak diminta.
- Mengubah filter, navigasi tanggal, ekspor, atau paginasi — perilaku lama harus tetap.
- Menyembunyikan/meringkas daftar transaksi di balik interaksi — pengguna meminta daftar tetap tampak di bawah ringkasan.

## Open Questions

- Tidak ada. Strategi implementasi agregasi seluruh hasil sesuai filter ditentukan pada tahap plan tanpa mengubah kontrak publik yang ada.
