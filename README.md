# CCFS Mermaid 12.4.1 — Syntax-error resilience hotfix

## Gejala
Jawaban AI menghasilkan diagram Mermaid tidak valid, dan Mermaid 12 menambahkan gambar besar bertuliskan "Syntax error in text" di luar area chat / di bawah halaman CCFS.

## Perubahan
- Hanya mengubah `src/features/ai/components/AiMessageRenderer.jsx` secara terarah.
- Mengaktifkan `suppressErrorRendering: true` di `mermaid.initialize()` (fitur Mermaid 12).
- Memvalidasi kode lebih dahulu dengan `mermaid.parse(code, { suppressErrors: true })` sebelum `mermaid.render()`.
- Jika sintaks salah, tampilkan pesan ramah dan kode mentah **di dalam chat** seperti fallback yang sudah ada.
- Menambahkan helper `mermaidSafety.mjs` serta 7 unit test. Tidak mengubah database, Chat History, Smart Context, Context Viewer, Task Planning, provider AI atau API.
- Installer fail-closed ketika file sumber tidak cocok. Backup otomatis dibuat sebelum penulisan file; instalasi ulang tidak menduplikasi kode.

## Instalasi Windows PowerShell

Ekstrak ZIP. Jalankan di folder hasil ekstrak:

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
```

Hanya lanjutkan jika `CHECK OK`. Untuk memastikan hasil, di proyek jalankan:

```powershell
cd "D:\Projects\Command Center\command-center"
node --test checks/ai.mermaid-safety.spec.mjs
npm run build
npm run lint
```

Restart frontend Vite jika diperlukan (`Ctrl+C`, `npm run dev -- --port 5173 --strictPort`) dan lakukan `Ctrl+Shift+R`.
Backend tidak perlu restart karena tidak ada file backend yang diubah.

## Test manual
1. Buka AI Assistant dan percakapan yang sebelumnya menampilkan error besar.
2. Refresh penuh halaman. Diagram yang invalid harus berubah menjadi pemberitahuan kecil dan blok kode di **dalam balon chat**. Tidak boleh ada gambar "Syntax error in text" besar di bagian bawah halaman.
3. Dalam chat baru, kirim prompt: `Buat diagram Mermaid sederhana, flowchart LR, R1 --> R2, dalam fenced code block mermaid.` Diagram valid harus bisa dirender.
4. Cek Chat History, Smart Context, Task Planning, Notes permissions, dan OpenRouter tetap berfungsi.

## Rollback
Backup berada di `.ccfs-backups/mermaid-resilience-YYYY.../src/features/ai/components/AiMessageRenderer.jsx`. Saat Vite sudah dihentikan, salin file renderer dari backup untuk memulihkan versi sebelumnya. Dua file baru (`mermaidSafety.mjs` dan `checks/ai.mermaid-safety.spec.mjs`) dapat dihapus jika tidak lagi digunakan.

## Batas verifikasi
Unit test dan installer diuji terpisah. Perilaku browser dengan diagram asli dari provider AI perlu divalidasi pada proyek Windows pengguna. Tidak secara otomatis 'memperbaiki' sintaks diagram yang dibuat AI; hanya mengisolasi kegagalannya.
