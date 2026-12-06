# CCFS Phase 5.4.9 — Weekly Review & Productivity Reports

Paket ini hanya mengintegrasikan komponen tambahan di Task Insights 5.4.8.
Tidak ada perubahan pada AppShell, AIAssistantUnifiedPage, backend, konfigurasi provider, PostgreSQL, atau data Tasks.

## Instalasi — Windows PowerShell

1. Ekstrak SELURUH ZIP (termasuk folder `payload`).
2. Buka PowerShell dari folder hasil ekstrak `ccfs-phase5-4-9-weekly-safe`.
3. Periksa terlebih dulu:

   py .\install.py "D:\Projects\Command Center\command-center" --check

4. HANYA jika `CHECK OK`, pasang:

   py .\install.py "D:\Projects\Command Center\command-center"

5. Jalankan pengujian dari folder proyek CCFS:

   node --test checks/ai.weekly-review.spec.mjs
   npm run build
   npm run lint

6. Buka AI Assistant > Task Insights > Weekly Review & Reports.

## Fitur

- Pilih minggu berjalan atau 1–4 minggu ke belakang (Senin–Minggu).
- Lihat snapshot status tugas, deadline, dependensi, dan project.
- Statistik aktivitas hanya memakai entri `history.action` Created / Completed bertanggal valid.
- Export Markdown lewat browser, tanpa upload data.
- Tombol opsional menyiapkan prompt review AI, **setelah** memeriksa `Knowledge Access > Tasks & Projects` dan meminta konfirmasi. Prompt tidak dikirim hingga pengguna menekan Send.
- Tidak ada penulisan data Tasks, tidak ada database migration, tidak ada pengiriman otomatis.

## Penting: batasan interpretasi

Saat memilih minggu lalu, total selesai/aktif, project, dan tenggat tetap merupakan **snapshot saat laporan dibuat**, BUKAN kondisi pada minggu lalu. Aktivitas Created dan Completed berasal dari history yang masih tersedia, yang bisa tidak lengkap (misalnya hasil impor, riwayat terpotong atau data dihapus). Karena itu perhitungan tindakan bukan audit lengkap.

## Kompatibilitas dan pemulihan

Installer memasang hanya `src/features/ai/components/TaskInsightsPanel.jsx` dan 4 file baru.
Pemeriksaan sengaja mengharuskan import dan mount `ProductivityDashboard` dari 5.4.8 identik dengan bentuk installer 5.4.8. Jika kode lokal berbeda, installer menolak perubahan. **Jangan hapus pemeriksaan atau memaksa pasang.**

Backup file lama otomatis berada di `.ccfs-backups/phase-549-<timestamp>/src/features/ai/components/TaskInsightsPanel.jsx`.
Jika aplikasi perlu dikembalikan, hentikan server Vite, salin file backup tersebut ke lokasi aslinya, lalu hapus keempat file tambahan hanya jika benar-benar ditambahkan oleh paket ini (pastikan tidak dipakai fase lain). Data Tasks tidak perlu dipulihkan karena tidak disentuh.

Installer dan unit test paket telah diuji pada fixture representatif dari tahap 5.4.8, **bukan** build lengkap pada proyek Windows pribadi. Selalu cek `--check`, lalu `npm run build`, `npm run lint`, dan fungsi-fungsi lama sebelum menandai selesai.
