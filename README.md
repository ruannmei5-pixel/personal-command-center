# CCFS AI Assistant — Topology Zoom Hotfix

Fitur: Mermaid dan gambar yang ditampilkan dari Markdown AI dapat diklik dan dibuka pada viewer hampir fullscreen. Viewer memiliki zoom 50–400%, tombol reset, scroll untuk navigasi, Escape, dan tombol tutup.

## Instalasi

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
```

Instalasi tidak mengubah database atau backend. Installer memeriksa `AIAssistantUnifiedPage.jsx`, memastikan renderer keamanan Mermaid terbaru terpasang, lalu menambal hanya beberapa marker pada `AiMessageRenderer.jsx`. Komponen baru tidak menimpa kode fase 5.4.5. Jika target tidak cocok, instalasi ditolak dan tidak mengubah file.

## Verifikasi

```powershell
cd "D:\Projects\Command Center\command-center"
npm run build
npm run lint
npm run dev -- --port 5173 --strictPort
```

- Buka jawaban AI yang berisi Mermaid **valid**; klik **Perbesar diagram**; tekan **+**, **−**, **Reset**, lalu **Esc**.
- Minta AI menyertakan gambar dengan Markdown `![Topologi](https://example.com/topology.png)` menggunakan URL gambar asli yang memang dapat diakses, lalu klik gambarnya. Viewer sama.
- Buka pesan Mermaid invalid dari chat lama; fallback kode tetap terlihat dan **Perbesar diagram** tidak muncul.
- Periksa Chat History, Smart Context dan Task Planning masih ada.

Tidak semua provider menghasilkan gambar inline; diagram Mermaid harus dihasilkan model sebagai fenced code block bahasa `mermaid`. Zoom tidak membenarkan sintaks Mermaid yang salah. Sumber gambar eksternal dapat gagal dimuat atau memerlukan izin website.

## Rollback

Installer mencetak lokasi backup `.ccfs-backups/topology-zoom-...`. Untuk membatalkan, hentikan Vite dan kembalikan `src/features/ai/components/AiMessageRenderer.jsx` dari folder backup, lalu hapus dua file baru `TopologyZoomViewer.jsx` dan `topology-zoom.css` apabila tidak dipakai perubahan lain.
