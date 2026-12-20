# Spec Delta: Rentang Tanggal Bebas untuk Transaksi

Status: aprroved  
Berlaku pada: [SPEC-transactions.md](SPEC-transactions.md)  
Ide awal: [docs/ideas/filter-rentang-tanggal-transaksi.md](docs/ideas/filter-rentang-tanggal-transaksi.md)

## Objective

Pemilik Lontu kadang perlu mencari transaksi di luar batas siklus/bulan/tahun yang tersedia. Tambahkan mode rentang tanggal bebas sebagai pilihan sekunder di daftar transaksi, tanpa mengubah mode periode sebagai default atau alur utama.

## Current Behavior

[SPEC-transactions.md § Keputusan 10](SPEC-transactions.md) menetapkan filter daftar di URL dan label periode sebagai siklus menurut `users.cycle_start_day`; client menerjemahkan periode menjadi `from`/`to`. Param API `from` dan `to` sudah opsional, inklusif, dan dipakai oleh list, totals, serta export. Rentang tanggal bebas saat ini dinyatakan di luar cakupan.

## New Behavior

- Mode **Periode** tetap menjadi default dan membuka periode siklus berjalan seperti sekarang.
- Sediakan tindakan sekunder **Rentang tanggal** untuk beralih ke mode rentang bebas. Jangan menyamakan penonjolannya dengan navigasi periode rutin.
- Mode, tanggal mulai, dan tanggal akhir tercermin di query URL. Memuat atau membagikan URL tersebut memulihkan filter yang sama.
- Tanggal mulai dan akhir bersifat inklusif. Keduanya harus berupa tanggal valid dengan batas domain transaksi saat ini: `2000-01-01` sampai hari ini menurut `Asia/Jakarta`. Tanggal mulai tidak boleh setelah tanggal akhir. Rentang parsial diperbolehkan karena API mendukung batas opsional.
- Rentang yang diterapkan harus identik untuk daftar, totals, dan export. Kontrak API `from`/`to` tidak berubah.
- Filter lain yang sudah ada (`type`, `accountId`, `categoryId`) tetap dapat digunakan bersama rentang tanggal.
- Saat pengguna meninggalkan mode rentang lalu kembali ke mode Periode, pertahankan nilai periode terakhir. Parameter mode rentang tidak boleh mengubah atau menghapus pilihan periode tersebut.
- Perubahan filter mengganti URL dengan pola navigasi saat ini (`router.replace`) dan mengosongkan cursor/paginasi agar hasil dimulai dari awal.
- Input tanggal menggunakan kontrol native `<input type="date">`; tidak menambah dependency kalender.

Query parameter yang diusulkan: `dateMode=range` untuk mode rentang, dengan `from` dan `to` sebagai batas tanggal. Jika `dateMode` tidak ada, perilaku periode lama berlaku. Ketika kembali ke mode periode, hapus `dateMode`, `from`, dan `to`, pertahankan `period` serta filter lain. Parameter mode rentang yang tidak lengkap tetap valid jika hanya satu batas tanggal diberikan. Parameter tanggal tidak valid atau `from > to` ditangani sebagai filter tidak valid dengan validasi yang konsisten pada UI; API tetap menjalankan validasi batas tanggalnya sendiri.

## Success Criteria

- [ ] Tanpa parameter mode rentang, URL lama menghasilkan mode Periode dan periode siklus berjalan dengan perilaku yang tidak berubah.
- [ ] Tindakan sekunder membuka form rentang tanggal, dan pengguna dapat mengatur batas awal, batas akhir, atau keduanya.
- [ ] Tanggal di URL mengisi ulang kontrol yang sesuai setelah reload; URL rentang dapat dibagikan untuk melihat filter yang sama.
- [ ] Batas tanggal disertakan (inclusive) dan hasil list, totals, serta CSV export memakai nilai `from`/`to` yang sama.
- [ ] Kombinasi dengan filter tipe, akun, dan kategori tetap bekerja.
- [ ] Rentang `from > to` tidak dikirim sebagai filter aktif; UI menampilkan validasi dan memberi cara memperbaikinya.
- [ ] Beralih kembali ke Periode mempertahankan periode terakhir dan filter lainnya, serta membersihkan parameter rentang.
- [ ] Mengubah rentang atau filter lain menghapus cursor sehingga paginasi dimulai kembali.
- [ ] Layout dapat digunakan pada lebar 360 px, target sentuh minimal 44×44 px, dan input memenuhi ukuran font minimum proyek 16 px.
- [ ] Tidak ada perubahan kontrak endpoint, skema database, migrasi, atau dependency.

## Boundaries

Mewarisi seluruh batasan dari [SPEC-transactions.md](SPEC-transactions.md) dan aturan repository. Delta khusus:

- **Always:** gunakan `from`/`to` API yang sudah ada; filter semua data melalui query server yang sudah ada; validasi query di client dan server sesuai kontrak; pertahankan URL sebagai sumber state filter; ikuti desain `DESIGN.md` dan aksesibilitas/mobile rules proyek.
- **Ask first:** perubahan kontrak API, perubahan perilaku periode yang ada, schema/migrasi database, atau dependency baru.
- **Never:** mengubah atau menghapus filter periode lama secara diam-diam; melemahkan validasi; memfilter hanya di client setelah mengambil semua transaksi; mengekspos data transaksi lintas pemilik.

## Inherited Project Context

- **Stack:** Next.js 16.4.4 App Router, React 19.3, TypeScript strict, Tailwind v4, SWR, Zod v4, Drizzle 1.0.0-rc.4; versi dan batas lain diwarisi dari `AGENTS.md` dan spesifikasi modul.
- **Commands:** `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`; gunakan `pnpm`.
- **Project structure:** UI transaksi di `components/transactions/`; URL/filter dan domain di `lib/`; data fetching di `hooks/`; API di `app/api/transactions/`; pengujian di `tests/`. Detail file akan dikonfirmasi pada tahap plan.
- **Code style:** TypeScript strict, file kebab-case, komponen PascalCase, hook `useX`, Prettier sebagai formatter; komentar hanya untuk alasan yang tidak tampak dari kode. API mutations tetap melalui route handlers, tidak memakai server actions.
- **Testing:** Vitest; tes unit untuk parsing/validasi filter dan tes API/query yang relevan mengikuti pola `tests/`. Tambahkan tes untuk kompatibilitas URL lama, mode range, batas parsial/inklusif, kombinasi filter, reset cursor, dan konsistensi params export/totals. Jalankan tes terfokus serta pemeriksaan lint/typecheck yang relevan.

## Out of Scope (Deferred)

- Preset seperti 7/30 hari terakhir — kebutuhan ini sesekali dan preset menambah pilihan yang tidak diperlukan.
- Perbandingan dua rentang atau ringkasan analitis baru — bukan kebutuhan pencarian daftar.
- Rentang bebas di dashboard atau modul lain — perubahan ini hanya untuk daftar transaksi dan endpoint turunannya.
- Mengingat rentang terakhir lintas sesi tanpa URL — URL cukup untuk memulihkan/membagikan pilihan.

## Open Questions

- Tidak ada keputusan produk yang terbuka. Nama parameter `dateMode` dan perilaku validasi URL adalah kontrak implementasi yang ditetapkan oleh delta ini; bila bertentangan dengan pola parser saat ini, ajukan perubahan sebelum implementasi.
