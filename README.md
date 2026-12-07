# CCFS Phase 5.6.3 — Workflow Execution History & Audit Trail

**Read-only**, memakai `task.history` yang sudah ada: tidak ada tabel database baru, tidak ada perubahan fungsi `setTasks`, dan tidak ada panggilan AI.

## Instalasi (Windows PowerShell)

Ekstrak **seluruh ZIP**. Buka PowerShell di folder `ccfs-phase5-6-3-safe` yang berisi `install.py` dan `payload`.

```powershell
py .\install.py "D:\Projects\Command Center\command-center" --check
py .\install.py "D:\Projects\Command Center\command-center"
```

Jalankan baris kedua **hanya jika** hasil baris pertama `CHECK OK`.

## Uji setelah instalasi

```powershell
cd "D:\Projects\Command Center\command-center"
node --test checks/automation.audit.spec.mjs
npm run build
npm run lint
```

Buka `http://localhost:5173/#/automation-center`. Di bawah Rule Builder terdapat **Workflow Execution History**; pilih sumber/periode dan export CSV.

## Batasan yang disengaja

- Hanya membaca event `Rule Builder: priority to ... (manually approved)` dan `Workflow: priority to ... (manually approved)` yang sudah tersimpan di `task.history`.
- **Tidak** mencatat percobaan yang ditolak/konflik, dan **tidak** mengklaim data sudah tersinkron ke PostgreSQL.
- History Tasks bisa dibatasi (maksimal 100 event per task pada sistem yang ada), dan akan hilang bersama task jika task dihapus.
- Rentang waktu berbasis UTC, dan judul/project/priority yang ditampilkan adalah **kondisi tugas sekarang**, bukan snapshot saat event.
- Ekspor CSV berisi judul dan project tugas; periksa sebelum membagikannya.
- Installer hanya mengubah `src/features/automation/AutomationCenterPage.jsx` (dua sisipan), membuat 4 file baru, dan membuat backup asli di `.ccfs-backups`.
- Tidak menimpa file berbeda, tidak menggandakan pemasangan, dan menerima LF/CRLF Windows.

Jika `INSTALL BLOCKED`, **jangan** mengubah/menghapus validasi. Kirim pesan error untuk pemeriksaan kode lokal.
