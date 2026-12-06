# CCFS Phase 5.5.2 — AI Error Recovery (Manual & Safe)

Fitur ini memperbaiki alur pemulihan ketika AI gagal menjawab atau jawaban gagal disimpan. **Tidak ada retry otomatis.**

## Persyaratan

- Proyek CCFS React/Vite yang telah memiliki `src/features/ai/AIAssistantUnifiedPage.jsx` dan `package.json`.
- Jalur chat versi Unified Page dengan `send(event)` dan `storeSession()`; installer tidak menimpa custom send flow yang tidak dikenal.
- Python 3; Node.js dan npm untuk pengujian.
- Ekstrak **seluruh ZIP**, jangan menyalin `install.py` saja.

## Instalasi Windows (PowerShell)

Buka PowerShell dalam folder `ccfs-phase5-5-2-safe` hasil ekstrak ZIP:

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
```

Lanjut **hanya** jika `CHECK OK - no files modified`:

```powershell
py .\install.py "D:\Projects\Command Center\command-center"
```

Lakukan test:

```powershell
cd "D:\Projects\Command Center\command-center"
node --test checks/ai.error-recovery.spec.mjs
npm run build
npm run lint
```

## Alur pemulihan

1. Gagal membuat chat baru: draft dikembalikan ke kolom input.
2. Status penyimpanan pesan tidak pasti: klik **Periksa status pesan**. Server diperiksa sebelum mengetik atau mengirim ulang. Jika pesan sudah tersimpan, UI menawarkan percobaan ulang yang harus kamu konfirmasi.
3. Provider gagal setelah pesan pengguna disimpan: klik **Tinjau & coba lagi**. UI meminta konfirmasi dan mengambil ulang riwayat server sebelum membuat permintaan baru. Tidak ada pesan pengguna kedua.
4. Model sudah menjawab tetapi penyimpanan jawaban gagal: klik **Periksa & simpan jawaban**. Browser memeriksa riwayat server, lalu menyimpan jawaban yang sudah ada **tanpa memanggil AI lagi**.
5. Jika browser dimuat ulang, chat yang berakhir pada pesan pengguna dapat ditinjau untuk retry manual. Persetujuan Smart Context yang tidak tersimpan harus diperiksa/disetujui ulang.

**Penting:** timeout tidak membuktikan request sebelumnya gagal diproses. Retry manual dapat menambah pemakaian token/biaya. Sistem memberi peringatan sebelum retry. Tidak ada janji exactly-once terhadap layanan AI eksternal.

## File yang diubah

- `src/features/ai/AIAssistantUnifiedPage.jsx` — hanya fungsi send, error API code, status recovery, dan panel recovery. Tidak merombak struktur Chat History, Knowledge Access, AI Provider, Health Monitor atau Task Insights.

## File yang ditambahkan

- `src/features/ai/aiErrorRecovery.mjs` — fungsi validasi/pengelompokan error yang dapat diuji.
- `src/features/ai/components/AiRecoveryNotice.jsx` — UI tindakan pemulihan.
- `src/features/ai/ai-recovery.css` — styling scoped.
- `checks/ai.error-recovery.spec.mjs` — unit tests.

## Pengaman

- Preflight `--check` read-only; menolak lokasi project salah, payload tidak lengkap, kode send tak dikenal, dan konflik nama file.
- Instalasi idempotent, kode sumber asli dibackup ke `.ccfs-backups/ai-recovery-552-*`.
- Installer mengembalikan file asli jika penulisan gagal.
- Tidak mengubah database, backend, API key, izin, atau data Tasks.
- Tidak membuat jadwal maupun retry otomatis.

## Pengujian paket

- 13 unit test pure recovery logic lulus.
- Smoke tests instalasi pada proyek tiruan LF/CRLF lulus (`python smoke_test.py`).
- Parse JSX baru pada TypeScript compiler lulus.
- **Belum** dilakukan build aplikasi CCFS pengguna secara penuh; jalankan `npm run build` dan `npm run lint` di laptop.

## Jika muncul INSTALL BLOCKED

**Jangan memaksa** pemasangan. Salin output `--check`, lalu periksa file lokal yang berbeda. Backup hanya memuat file kode, bukan ekspor data pengguna.
