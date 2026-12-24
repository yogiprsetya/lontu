# Spec Delta: Split Expense Transaction

Status: approved · 2026-12-23
Berlaku di atas: [SPEC-transactions.md](SPEC-transactions.md)

## Objective

Pengguna dapat membagi satu transaksi expense yang sudah tercatat menjadi dua transaksi expense melalui layar edit. Nominal yang dimasukkan menjadi nominal transaksi baru; nominal transaksi lama dikurangi sebesar nominal tersebut. Ini memudahkan pengguna memisahkan satu pembelian ke kategori berbeda tanpa mengubah jumlah total pengeluaran.

## Current Behavior

Transaksi expense dapat diedit atau dihapus di `/transactions/{id}`. Tidak ada aksi split maupun kontrak split di [SPEC-transactions.md](SPEC-transactions.md).

## New Behavior

Dari editor transaksi expense, pengguna dapat memulai aksi split dengan memasukkan nominal dan memilih kategori transaksi baru. Split mengurangi nominal transaksi asal dan membuat satu transaksi expense baru.

Transaksi baru mewarisi akun, tanggal, dan deskripsi dari transaksi asal. Kategori awal transaksi baru terisi dengan kategori asal dan dapat diganti; kategori yang sama tetap diperbolehkan. Nominal transaksi asal tetap memakai kategori asal.

Operasi harus atomik: jika salah satu perubahan gagal, transaksi asal tidak boleh berubah sebagian dan transaksi baru tidak boleh tertinggal sendiri.

## Success Criteria

- Aksi split tersedia hanya untuk transaksi bertipe `expense`; tidak tersedia untuk income, saving, transfer, adjustment, atau revaluation.
- Input nominal split wajib bilangan bulat rupiah, lebih besar dari 0, dan lebih kecil dari nominal expense asal. Setelah split, nominal asal dan baru masing-masing positif.
- Nominal akhir transaksi asal = nominal asal sebelum split − nominal split; nominal transaksi baru = nominal split. Jumlah keduanya sama persis dengan nominal asal sebelum split.
- Transaksi baru adalah expense, memakai akun, tanggal, dan deskripsi asal; kategori default sama dengan asal tetapi dapat diganti ke kategori spending yang valid dan aktif milik pengguna. Kategori yang sama diperbolehkan.
- Kedua perubahan dilakukan atomik di server dan hanya pada transaksi milik pengguna yang sedang login. Input tidak valid, referensi tidak valid, transaksi bukan expense, atau transaksi tidak ditemukan tidak meninggalkan perubahan parsial.
- Setelah sukses, daftar transaksi, saldo akun, total expense, budget, dan dashboard ter-revalidasi melalui mekanisme mutasi transaksi yang ada.
- UI menyediakan keadaan validasi, loading, sukses, serta galat yang dapat dipahami; aksi tetap dapat digunakan pada viewport 360×800 dan target sentuh minimal 44×44 px.
- Tes unit/API membuktikan aturan nominal, pewarisan field, pemilihan kategori, atomicity saat kegagalan, isolasi pengguna, serta revalidasi yang relevan.

## Boundaries

- Perubahan hanya berlaku bagi transaksi `expense` yang sudah tersimpan.
- Tidak menambah tipe transaksi baru atau mengubah jumlah total transaksi.
- Tidak mencakup pemecahan menjadi lebih dari dua transaksi, split transfer/fee, income/saving, atau undo khusus setelah split.
- Kontrak API dan mekanisme persistensi harus mengikuti aturan `SPEC-transactions.md`; keputusan implementasi detail diputuskan pada tahap rencana.

## Open Questions

- Tidak ada pertanyaan produk yang tersisa dari klarifikasi: split expense saja; nominal baru harus > 0 dan < nominal asal; kategori baru boleh sama; akun, tanggal, dan deskripsi diwariskan, sedangkan kategori baru default ke kategori asal dan dapat diganti.
