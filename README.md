# CCFS — Regression 3.6.5 Hotfix

Mengatasi error yang tercatat pada `npm test` pengguna (7 gagal / 130 berhasil):

- Node ESM import `preferences.js` kehilangan ekstensi
- file `engineeringAccuracy.test.js` berada di root, bukan `src/features/engineering/__tests__`
- tes shortcut lama masih menganggap route hanya 7, padahal sidebar sekarang 17 halaman
- Node unit-test command palette mengimpor file registry JSX React secara tidak langsung
- agent ping menandai output tak dikenal dan proses timeout sebagai hasil no-reply

Jalankan dari PowerShell di direktori berisi `install.py`:

```powershell
py install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
npm test
npm run lint
npm run build
```

Installer memvalidasi struktur sebelum menulis, membuat backup semua file yang diganti di root proyek dengan awalan `.ccfs-regression-hotfix-backup-`, dan hanya menghapus **file test duplikat yang salah tempat** setelah membuat backup. Tidak mengubah browser data, diagrams, `agent/targets.json`, inventaris AP, atau data monitor.

**Batasan:** Patch menggunakan struktur GitHub `main` yang telah diperiksa. Jika file di laptop berbeda, installer berhenti dengan aman. Setelah perbaikan awal, pengujian lain mungkin mulai berjalan yang sebelumnya tertahan oleh kegagalan impor; periksa output penuh. Jangan menganggap patch final lulus sebelum `npm test` memberi 0 fail.
