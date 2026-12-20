# Filter Rentang Tanggal Transaksi

## Problem Statement
Bagaimana membantu pemilik Lontu mencari transaksi pada rentang tanggal bebas ketika diperlukan, tanpa mengganggu alur periode siklus yang digunakan sehari-hari?

## Recommended Direction
Pertahankan filter periode siklus sebagai alur utama dan default halaman. Sediakan pilihan sekunder yang jelas untuk membuka mode **Rentang tanggal**, karena pengguna hanya membutuhkannya sesekali.

Dalam mode rentang, pengguna memilih tanggal mulai dan akhir yang inklusif. Simpan mode dan tanggal di URL agar filter dapat dipulihkan saat halaman dimuat ulang atau dibagikan. Terapkan rentang yang sama ke daftar, total, dan ekspor. Saat kembali ke mode periode, pertahankan periode terakhir yang dipilih.

## Key Assumptions to Validate
- [ ] Pilihan sekunder cukup mudah ditemukan saat pengguna sesekali memerlukan rentang bebas.
- [ ] Tanggal mulai dan akhir di URL memadai untuk memulihkan atau membagikan filter.
- [ ] Rentang yang sama pada daftar, total, dan ekspor sesuai harapan pengguna.

## MVP Scope
- Default ke periode siklus saat ini.
- Sediakan tindakan sekunder **Rentang tanggal** untuk membuka mode rentang.
- Input tanggal mulai dan akhir inklusif, dengan validasi tanggal mulai tidak melewati tanggal akhir.
- Simpan mode dan tanggal rentang di URL.
- Gunakan batas tanggal yang sama untuk daftar transaksi, total, dan ekspor.
- Pertahankan periode terakhir yang dipilih ketika pengguna kembali ke mode periode.
- Pastikan kontrol berfungsi baik di layar ponsel.

## Not Doing (and Why)
- **Preset seperti “7 hari terakhir”** — kebutuhan sesekali belum membenarkan pilihan tambahan.
- **Perbandingan antar-rentang** — memperluas fitur dari pencarian menjadi analisis.
- **Mengubah definisi periode siklus** — tidak diperlukan untuk mendukung rentang khusus.
- **Mengubah default halaman dari periode siklus** — alur utama tetap tidak berubah.

## Open Questions
- Tidak ada untuk konsep MVP; kontrak URL dan perilaku validasi perlu dipastikan saat spesifikasi teknis diperbarui.
