# Tasks: Ringkasan Harian Transaksi

Source spec: `SPEC-daily-transaction-summary.md`

- [x] Task 1: Buat hook ringkasan harian berbasis totals API dan uji konstruksi key/filter per tanggal.
- [ ] Task 2: Render ringkasan income/expense pada heading tanggal dan verifikasi layout 360 px.

## Checkpoint: Data path (after Task 1)
- [x] Tes hook lulus; filter aktif dan batas tanggal satu hari dipertahankan.
- [x] API tetap menggunakan kontrak totals yang ada.

## Checkpoint: Complete (after Task 2)
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, dan `pnpm build` lulus.
- [ ] Layout 360 px diverifikasi; transaksi tetap tampil di bawah ringkasan.
