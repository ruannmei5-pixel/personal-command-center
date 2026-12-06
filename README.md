# CCFS — Grouped Sidebar & Engineering Routing

Menambahkan grup WORKSPACE / ENGINEERING / INTELLIGENCE / SYSTEM sesuai desain yang diminta. **Tasks, Notes, Activity** tetap menggunakan ID lama, hanya label yang berubah.

Installer juga mengintegrasikan modul Phase 3.1 dan 3.2 jika belum terpasang. Source diambil dari bundle fase yang sudah dibuat, dan file fitur lama tidak ditimpa jika sudah terintegrasi. Modul mendatang ditampilkan sebagai Coming Soon.

## Windows

Ekstrak ZIP, buka terminal dalam folder hasil ekstraksi dan jalankan:

```powershell
py scripts/install.py "D:\Projects\Command Center\command-center"
cd "D:\Projects\Command Center\command-center"
npm test
npm run build
npm run dev
```

Buka `http://localhost:5173/#/network-topology` dan `http://localhost:5173/#/network-toolkit`.

**Penting:** Backup source dan data terlebih dahulu. Installer membuat file `.pre-nav-restructure.bak` untuk file yang diganti; installer Phase 3 membuat backup sendiri untuk integrasi repository.

Jika struktur proyek kamu sudah dimodifikasi secara signifikan, installer akan berhenti jika anchor yang dibutuhkan tidak ditemukan. Jangan menghapus data lokal/IndexedDB untuk memperbaikinya.

## Menu baru
- WORKSPACE: Overview, Tasks & Projects, Knowledge Base, Calendar, Analytics
- ENGINEERING: Network Toolkit, Topology Designer, Configuration Library, Developer Tools, Network Monitor
- INTELLIGENCE: AI Assistant, Automation Center, Command Palette
- SYSTEM: Quick Tools, Activity Center, Integrations, Settings

Command Palette membuka modal DevTools CFS. Halaman Analytics, Configuration Library, Developer Tools, Network Monitor, Automation Center, Integrations belum diimplementasikan dan tampil sebagai Coming Soon.
