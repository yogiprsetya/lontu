# Plan phase 43: Rentang tanggal bebas transaksi

Index: [plan.md](plan.md) · Todo: [todo-43.md](todo-43.md) · Spec: [SPEC-transaction-date-range.md](../SPEC-transaction-date-range.md)

## Tujuan

Pemilik dapat sesekali beralih dari periode siklus ke rentang tanggal bebas pada daftar transaksi. Periode siklus tetap default; rentang inklusif tersimpan di URL dan konsisten dipakai daftar, total, serta ekspor tanpa mengubah kontrak API.

## Dependency graph

```text
T153 Filter domain + URL contract + unit tests
  └──► T154 Range mode UI + URL transition behavior
          └──► T155 End-to-end filter propagation + regression verification
```

`filtersToSearchParams` sudah menjadi satu sumber untuk key SWR daftar/totals dan `exportHref`; memperluas `ListFilters` di sana akan meneruskan batas tanggal tanpa perubahan endpoint. UI integrasi berada di `TransactionsView`, dengan `PeriodStepper` hanya tampil pada mode periode.

## Keputusan implementasi

- Pertahankan `period` di `ListFilters` sebagai periode terakhir yang dipilih, dan tambahkan mode rentang serta batas `from`/`to`; kontrak query API tetap hanya `from`/`to`.
- URL tanpa `dateMode=range` tetap memakai parsing periode yang lama. URL range memakai `dateMode=range`, dengan `from`/`to` opsional.
- Param range yang cacat/tidak valid atau terbalik tidak boleh menghasilkan query rentang aktif; tampilkan validasi UI dan jangan mengirim batas yang tidak valid ke API. Detail implementasi harus mengikuti spesifikasi dan tes karakterisasi yang disetujui.
- Saat kembali ke mode periode, hapus parameter rentang saja, pertahankan `period` dan filter lain. Filter mutasi tetap memakai `router.replace` dan mereset cursor.
- Tidak ada schema DB, API route/schema, migrasi, atau dependency baru.

## Task list

### Phase 1: Kontrak filter — selesai (T153)
- T153 memperluas model filter, parser, serializer URL/API, serta unit tests. Harus menjaga URL lama dan periode siklus.

### Checkpoint: Kontrak filter
- Tes unit filter lulus; format URL lama dan baru terkarakterisasi sebelum UI dihubungkan.

### Phase 2: Alur UI — selesai (T154)
- T154 menambahkan kontrol sekunder **Rentang tanggal**, input tanggal native, validasi, dan transisi mode di halaman transaksi.

### Checkpoint: UI terhubung
- Uji manual mode periode/range, URL reload/share, batas parsial, kembali ke periode, dan lebar 360 px.

### Phase 3: Propagasi dan regresi — selesai (T155)
- T155 membuktikan filter range yang sama mencapai list, totals, export, filter lain, dan reset paginasi; jalankan verifikasi repo.

### Checkpoint: Selesai
- Tes relevan, lint, typecheck, dan build lulus; cek manual viewport dan alur transaksi masih tertunda di [todo-43.md](todo-43.md).

## Follow-up sebelum menutup fase

- Tampilkan validasi untuk URL range yang berisi tanggal invalid atau terbalik tanpa mengirim batas tersebut ke API.
- Verifikasi manual pada 360×800 dan 1024: mode periode/range, reload URL, kembali ke periode, `/expenses`, ekspor CSV, dan pagination.

## Risiko dan mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Filter periods lama tertimpa oleh `from`/`to` saat beralih mode | Tinggi | Pertahankan `period` terpisah dan uji transisi dua arah serta URL lama. |
| Daftar/totals/export memakai rentang berbeda | Tinggi | Gunakan `filtersToSearchParams` sebagai sumber batas bersama; cek `exportHref` dan key tests. |
| Input tanggal parsial atau tidak valid mengirim rentang yang salah | Sedang | Tetapkan parsing teruji, validasi batas domain serta urutan tanggal sebelum membentuk query API. |
| Cursor lama dipakai setelah filter berubah | Sedang | Pertahankan mekanisme key SWR yang mengikat filter dan reset query/navigation; verifikasi pagination dimulai dari awal. |
| UI memakan ruang pada penggunaan rutin | Rendah | Mode rentang menjadi tindakan sekunder; stepper tetap terlihat hanya pada mode periode. |

## Open questions

- Tidak ada. Jika pemeriksaan kode menunjukkan kontrak parser yang bertentangan dengan delta spec, berhenti dan minta keputusan sebelum mengubah perilaku yang disetujui.
