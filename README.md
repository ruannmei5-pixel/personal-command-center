# CCFS Phase 5.4.3 — Knowledge Base & Configuration Library Retrieval

Menambahkan **Configuration Library (`configs`)** ke Smart Context yang sudah mencari **Tasks** dan **Knowledge Base / Notes (`notes`)**. Perubahan dibuat untuk `AIAssistantUnifiedPage.jsx` yang sudah memuat `ContextPicker`, sehingga Chat History, OpenRouter, dan NVIDIA tidak diubah.

## Persiapan

Pastikan Phase 5.4.2 berjalan (endpoint POST `/api/sync/ai/context/search` aktif), login CCFS, dan sudah membuat backup data. Paket ini **tidak mengubah skema PostgreSQL**, akun, API key, sesi chat, atau file `.env`.

## Instalasi

Ekstrak ZIP. Di PowerShell pada folder `ccfs-phase5-4-3`:

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
```

Script memeriksa anchor kode sebelum menulis, membuat backup file yang diganti ke `.ccfs-backups/phase5-4-3-...`, dan aman dijalankan ulang. Jika `--check` gagal, **jangan paksa menimpa kode**: mungkin versi lokal sudah berbeda.

## Uji backend

```powershell
cd "D:\Projects\Command Center\command-center\backend"
node --test checks/ai.retrieval.spec.mjs checks/ai.retrieval.configs.spec.mjs
npm run test:ai
npm run start
```

**Restart backend port 4320** setelah mengubah kode, lalu restart Vite port 5173:

```powershell
cd "D:\Projects\Command Center\command-center"
npm run build
npm run lint
npm run dev -- --port 5173 --strictPort
```

Jika Vite sedang berjalan di 5173, gunakan proses tersebut atau hentikan proses lamanya terlebih dahulu; jangan menjalankan dua instance sekaligus.

## Verifikasi browser

1. Buka `http://localhost:5173/#/ai-assistant`, login CCFS.
2. Knowledge Access: aktifkan **Configuration Library** dan klik **Save permissions**. Untuk uji Knowledge Base, izinkan **Notes**.
3. Buat satu konfigurasi MikroTik OSPF di Configuration Library, dan simpan satu catatan di Knowledge Base; di `Settings > Account & Sync` pilih **Sync now** hingga antrean kosong.
4. Di AI Assistant, tulis `Jelaskan konfigurasi OSPF yang saya simpan`.
5. Smart Context: pilih **Configuration Library**, klik **Cari konteks**. Centang hasil, **baca cuplikan untuk memastikan tidak ada informasi sensitif**, lalu **Setujui sumber** dan klik **Send**.
6. AI seharusnya dapat menjawab dari cuplikan yang disetujui dan merujuk ke `[Source 1]` jika relevan.
7. Matikan izin Configuration Library, simpan, lalu ulangi pencarian. Server harus menolak akses ke sumber yang sudah tidak diizinkan.

## Batasan penting

- **Knowledge Base** CCFS menggunakan koleksi `notes` yang sudah didukung Phase 5.4.2. Phase ini menambahkan `configs`, bukan koleksi baru.
- Pencarian hanya pada `ccfs_records` akun yang **sudah sinkron**, bukan catatan lokal yang belum diunggah.
- Hasil pencarian tidak dikirim ke AI cloud sampai kamu **memilih dan menyetujuinya** untuk pesan tersebut.
- Cuplikan konfigurasi dibatasi **800 karakter** dan baris yang menyerupai kredensial disamarkan secara *best effort*. **Ini bukan filter rahasia sempurna**: jangan pilih atau setujui cuplikan berisi password, token, IP internal sensitif, atau data pribadi.
- Belum ada pembacaan topologi otomatis; itu untuk fase berikutnya.
- Jika endpoint pencarian memberi `404`, cek bahwa backend baru benar-benar berjalan. Pengujian `curl` tanpa cookie dengan header Origin dan `X-CCFS-Client` semestinya memberi **401**, bukan 404.
