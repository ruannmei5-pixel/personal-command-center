# CCFS Phase 5.4.8 — Productivity Dashboard (Safe Add-On)

## Cakupan

- Menambahkan **Productivity Dashboard** lipat di dalam panel **Task Insights** yang sudah terpasang.
- Grafik progres berbentuk batang untuk selesai, berjalan, tugas lain yang belum selesai.
- Deadline aktif: terlambat, 7 hari ke depan, setelah 7 hari, dan belum memiliki deadline.
- Progress per project (maksimal 5 project, prioritas berdasarkan jumlah tugas aktif).
- Maksimal tiga rekomendasi **berbasis aturan sederhana**. Tidak mengarang data tren riwayat.
- Read-only, **tidak** mengubah Tasks, backend, PostgreSQL, API, atau konfigurasi penyedia AI.
- Komponen ini **tidak membuat panggilan jaringan**. Tombol persetujuan AI lama tetap berada di Task Insights.

## Instalasi Windows

1. Extract ZIP sepenuhnya dan buka PowerShell di folder `ccfs-phase5-4-8-safe`.
2. Preflight (tanpa mengubah apa pun):

   `py .\install.py "D:\Projects\Command Center\command-center" --check`

3. **Hanya jika CHECK OK** jalankan:

   `py .\install.py "D:\Projects\Command Center\command-center"`

4. Verifikasi:

   ```powershell
   cd "D:\Projects\Command Center\command-center"
   node --test checks/ai.productivity-dashboard.spec.mjs
   npm run build
   npm run lint
   ```

5. Buka AI Assistant, klik **Task Insights**, lalu expand **Productivity Dashboard** di bawah metrik.

## Integrasi sengaja minimal

Hanya satu file lama yang dipatch:

`src/features/ai/components/TaskInsightsPanel.jsx`

Dua penambahan di file tersebut: import komponen baru dan JSX mount. Tidak ada perubahan pada:

- `src/features/ai/AIAssistantUnifiedPage.jsx`
- `src/app/AppShell.jsx`
- modul Chat History, Provider, Knowledge Access, Smart Context, Mermaid, Topology Zoom, atau Task Import
- backend, migrasi database, kredensial, atau data pengguna

File baru:

- `src/features/ai/components/ProductivityDashboard.jsx`
- `src/features/ai/productivityDashboard.mjs`
- `src/features/ai/productivity-dashboard.css`
- `checks/ai.productivity-dashboard.spec.mjs`

Installer **menolak** versi Task Insights berbeda (tidak menggunakan matching `</aside>` yang bermasalah pada V1–V3). Jika `INSTALL BLOCKED`, jangan memaksa atau menghapus pemeriksaan. Laporkan lognya agar patch bisa disesuaikan dengan kode lokal.

## Keamanan dan backup

- Preflight memvalidasi seluruh perubahan sebelum menulis.
- Backup otomatis file lama yang berubah ke `.ccfs-backups/phase-548-*`.
- Idempotent; tidak menggandakan import/render saat dijalankan kembali.
- Menolak overwrite file baru yang sudah ada dan berbeda.
- Rollback perubahan saat gagal menulis (backup yang sudah dibuat tetap ada).
- Installer tidak mencadangkan data Tasks. Gunakan fitur export/backup data CCFS jika dibutuhkan.

## Pengujian yang telah dilakukan pada paket

- `node --test`: **12/12 PASS** (unit test fungsi ringkasan).
- `smoke_test.py`: **PASS** (preflight, install, idempotence, backup, dan penolakan existing-file mismatch pada mock CCFS).
- Parser TypeScript JSX untuk komponen baru: **0 parse diagnostics**.

**Belum diuji**: `npm run build` dan `npm run lint` pada proyek Windows milik pengguna. Lakukan sendiri sesudah instalasi; jangan anggap sukses sebelum benar-benar berjalan.
