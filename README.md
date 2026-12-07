# CCFS Phase 5.6.5 — Automation Monitoring & Recovery

## Apa yang ditambahkan
Panel read-only di bawah Workflow Review Schedule (Phase 5.6.4), menampilkan status jadwal, jumlah due/paused, aturan hilang, dan kelainan struktur localStorage. Mengarahkan pengguna ke Rule Builder atau Schedule untuk pemulihan **manual**. Ekspor diagnostik JSON hanya berisi hitungan dan jenis masalah, bukan isi Tasks ataupun aturan.

Panel **tidak** menghapus jadwal, mengubah Tasks, menjalankan workflow, menggunakan AI API, menulis ke database, atau memproses background. Riwayat Task History adalah observasi lokal, **bukan bukti sinkronisasi database**. “Ditinjau” bukan “berhasil mengeksekusi”.

## Instalasi Windows
Ekstrak ZIP seluruhnya dan buka PowerShell di folder `ccfs-phase5-6-5-safe`.

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
py .\install.py "D:\Projects\Command Center\command-center"
```

Lanjutkan ke perintah instalasi kedua hanya jika baris pertama menghasilkan `CHECK OK`. Jika `INSTALL BLOCKED`, jangan paksakan.

## Pengujian
```powershell
cd "D:\Projects\Command Center\command-center"
node --test checks/automation.monitor.spec.mjs
npm run build
npm run lint
```

Buka `http://localhost:5173/#/automation-center`, lalu scroll ke bawah `Workflow Review Schedule`. Klik **Periksa ulang**, periksa jumlah dan status jadwal, dan coba navigasi ke Rule Builder/Jadwal tanpa mengubah tugas. Jika konfigurasi memang rusak, buat backup browser sebelum memperbaikinya secara manual.

## Batasan
- Tidak memerlukan migrasi PostgreSQL atau API backend.
- Installer hanya memodifikasi `AutomationCenterPage.jsx` dengan 2 sisipan dan menambah 4 file baru.
- Terdapat preflight, backup kode, rollback file bila terjadi kegagalan penulisan, dan pemasangan ulang yang idempoten.
- Tanggal status jadwal mengikuti jam komputer. Perubahan dari tab lain baru tercermin setelah **Periksa ulang**.
- Kode sumber user lokal dapat berbeda dari versi yang diuji; pengujian build lengkap tetap harus dijalankan di laptop user.
