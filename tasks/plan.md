# Implementation Plan: Split Expense Transaction

Source spec: [SPEC-transaction-splitting.md](../SPEC-transaction-splitting.md)

## Overview

Tambahkan aksi pada editor expense untuk mengurangi nominal expense asal dan membuat satu expense baru dari nominal yang dipisah, dengan akun, tanggal, dan deskripsi yang diwariskan. Kategori baru default ke kategori asal tetapi dapat dipilih ulang. Operasi harus atomik, menjaga total nominal, dan memakai invalidasi cache transaksi yang sudah ada.

## Architecture Decisions

- Pertahankan kontrak transaksi yang ada; sediakan operasi split spesifik (route baru atau aksi route detail) alih-alih menggabungkan dua write klien terpisah, karena dua PATCH/POST tidak atomik.
- Server memvalidasi bahwa asal adalah expense milik session user yang aktif, nominal split integer positif dan kurang dari nominal asal, serta kategori target aktif milik user dan bertipe spending.
- Dalam satu transaksi DB, kurangi nominal asal dan insert baris expense baru. Bila validasi kepemilikan atau write gagal, jangan tinggalkan perubahan parsial.
- Client memanggil API split melalui hook transaksi lalu menggunakan invalidasi `transactions` yang sama dengan mutasi lain; navigasi kembali ke daftar hanya setelah berhasil.
- Tidak ada migrasi atau dependency baru yang diperkirakan; route dan bentuk respons final ditetapkan saat implementasi setelah memeriksa panduan Next.js dan tipe Drizzle terpasang.

## Dependency Graph

```text
Kontrak validasi + mutasi atomik (server)
                  │
                  ▼
       Hook API + invalidasi cache
                  │
                  ▼
       UI split pada editor expense
                  │
                  ▼
      Verifikasi build dan alur manual
```

## Task List

### Phase 1: Kontrak dan mutasi aman
- [ ] Task 1: Tambahkan schema input split, operasi server atomik, route, dan tes API.

### Checkpoint: Server
- [ ] Tes API membuktikan nominal, pewarisan, kategori, isolasi user, serta tidak ada perubahan parsial saat gagal.
- [ ] `pnpm lint` dan `pnpm typecheck` lulus.
- [ ] Review kontrak respons dan batas atomisitas sebelum UI.

### Phase 2: Jalur UI lengkap
- [ ] Task 2: Tambahkan dialog/form split untuk editor expense dan hubungkan ke hook API.
- [ ] Task 3: Jalankan verifikasi akhir build dan alur responsif.

### Checkpoint: Complete
- [ ] Seluruh acceptance criteria `SPEC-transaction-splitting.md` terpenuhi.
- [ ] `pnpm lint && pnpm typecheck && pnpm test` lulus.
- [ ] Manual split expense pada 360×800 dan desktop; pastikan transaksi asal + baru tetap sama totalnya dan ringkasan terbarui.
- [ ] Review dengan pengguna sebelum merge.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Dua write terpisah meninggalkan data parsial | Tinggi | Satu endpoint dan satu transaksi DB; uji kegagalan insert/update |
| Asal diubah bersamaan oleh request lain | Sedang | Update bersyarat pada nominal/tipe/owner/aktif, atau kunci baris di transaksi; jika tidak cocok, kembalikan konflik tanpa insert |
| Kategori asing/terarsip/tidak sesuai jenis | Tinggi | Validasi server dengan helper ownership yang sama seperti create expense |
| Cache daftar, totals, dan dashboard stale | Sedang | Gunakan `invalidate("transactions")` setelah sukses; tes hook atau integrasi mengikuti pola mutasi tersedia |
| Generasi ID transaksi baru tidak konsisten dengan aturan transaksi | Sedang | Tentukan pola ID di implementasi berdasarkan skema dan create flow saat ini; jangan mengubah kontrak create umum tanpa kebutuhan |

## Open Questions

- Tidak ada pertanyaan produk terbuka; semua keputusan perilaku tercatat di delta spec.
- Pilihan bentuk route/response dan strategi concurrency merupakan detail teknis untuk ditentukan saat Task 1.