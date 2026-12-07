# CCFS Phase 5.6.6 — Final Integration, Security Audit & Regression

**Paket audit, bukan installer.** Tidak mengubah kode, Tasks, Chat History, aturan, atau PostgreSQL. Tidak menghubungi provider AI, tidak membaca `.env`, dan tidak menjalankan migrasi database.

## Windows / PowerShell

Ekstrak semua berkas ZIP, buka PowerShell di folder `ccfs-phase5-6-6-audit`.

### 1. Pemeriksaan baca-saja

```powershell
py .\audit.py "D:\Projects\Command Center\command-center" --check
```

`PASS`: pemeriksaan terpenuhi. `WARN`: perlu verifikasi manual. `INFO`: penjelasan, bukan kegagalan. `FAIL`: pemeriksaan yang harus ditangani. **`--check` tidak membuat berkas laporan dan tidak mengubah proyek.**

### 2. Audit test/build/lint

```powershell
py .\audit.py "D:\Projects\Command Center\command-center" --run
```

Menjalankan tes sasaran frontend, `npm run lint`, `npm run build`, `npm test` backend, dan `npm run test:ai` backend jika `node_modules` tersedia. **Build akan menghasilkan / menimpa `dist/`** (artefak build); tidak memodifikasi data pengguna. Laporan ringkas otomatis dibuat sebagai `audit-report.json` di folder audit, bukan di folder proyek. Hasil perintah sengaja tidak disimpan seluruhnya untuk menghindari kebocoran informasi sensitif dari log.

Jika langkah gagal, jalankan secara manual dari folder CCFS supaya log error terlihat:

```powershell
cd "D:\Projects\Command Center\command-center"
node --test checks/automation.*.spec.mjs
npm run lint
npm run build
cd backend
npm test
npm run test:ai
```

Perintah wildcard `node --test checks/automation.*.spec.mjs` dapat berbeda perilakunya tergantung versi Node/Shell; jalankan file spesifik jika diperlukan.

### 3. Pemeriksaan manual wajib

1. Buka `#/ai-assistant`: kirim pesan baru ke provider yang dipilih, lihat Chat History, Error Recovery (tanpa sengaja memutus backend), Health Monitor, Usage Analytics, Task Insights, Smart Context, diagram Mermaid dan Topology Zoom.
2. Buka `#/automation-center`: Rule Builder, Audit Trail, Schedule Review, Monitoring & Recovery. Verifikasi nomor/judul dan tombol berfungsi.
3. Buka `#/tasks`: Smart Notifications dan Workflow Automation. Pastikan hanya konfirmasi manual yang dapat mengubah prioritas Tasks.
4. Simpan dan periksa status sinkronisasi. `task.history` hanya riwayat pada Tasks saat ini, bukan audit log server yang tidak dapat diubah.
5. Pastikan aturan/jadwal tersimpan dalam localStorage browser (tidak tersinkron antarperangkat). Export/backup data sebelum perubahan berikutnya.
6. Jangan menyalin isi `.env` atau log yang mengandung kredensial ke chat. Jika ada FAIL, bagikan **nama check dan pesan error ringkas** tanpa token/secret.

### Batas audit

- Pemeriksaan statis mengandalkan sejumlah nama file/komponen. `WARN` bukan bukti fitur gagal; nama hotfix lokal dapat berbeda.
- Tidak melakukan pentest, tidak membuktikan keamanan mutlak atau sinkronisasi PostgreSQL.
- Tidak menjalankan tes database terintegrasi (`test:db`, `test:api`) karena memerlukan lingkungan backend/database hidup dan dapat mempengaruhi data pengujian. Jalankan secara terpisah pada database pengujian **bukan produksi**.
- Tidak ada penulisan ke repository kecuali output `dist/` ketika `--run` menjalankan build.
- Menutup Phase 5 hanya setelah unit test, build/lint, smoke test UI, dan status penyimpanan telah diperiksa.
