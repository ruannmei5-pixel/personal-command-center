# CCFS Phase 5.1 — AI Infrastructure & Provider Architecture

## Cakupan fase ini

- Mengaktifkan route sidebar `AI Assistant` yang sebelumnya placeholder.
- Antarmuka chat dengan penggantian provider, error yang jelas dan tombol New chat.
- Backend route terproteksi `/api/sync/ai/providers` dan `/api/sync/ai/chat`, memakai sesi CCFS Phase 4 yang sama, termasuk pemeriksaan CSRF.
- Adapter Ollama lokal (`/api/chat`, `stream:false`) dan OpenAI Responses API (`store:false`); hanya server membaca API key.
- Validasi pesan, maksimum 12 pesan dan 4000 karakter/pesan, batas 12 AI request/menit per akun.
- Error provider tidak menampilkan key, SQL, atau detail internal.
- 6 unit test terisolasi; tidak memerlukan PostgreSQL atau layanan provider untuk menjalankannya.

**Bukan bagian Phase 5.1:** riwayat permanen, retrieval Notes/Tasks, akses Knowledge Base, fungsi untuk memodifikasi tugas, dan Automation Center. Itu akan dibangun di fase berikutnya. Riwayat chat sementara hanya tersimpan dalam memory React selama tab aktif; jangan menganggapnya backup percakapan.

## Instalasi Windows

1. Ekstrak ZIP; buka PowerShell di folder hasil ekstrak.
2. Jalankan:

```powershell
py install.py "D:\Projects\Command Center\command-center" --check
py install.py "D:\Projects\Command Center\command-center"
```

3. Buka `backend/.env`. Tambahkan konfigurasi **sesuai provider yang ingin dipakai**, contoh lokal:

```dotenv
CCFS_AI_OLLAMA_ENABLED=1
CCFS_AI_OLLAMA_BASE_URL=http://127.0.0.1:11434
CCFS_AI_OLLAMA_MODEL=qwen3:4b
```

Jalankan Ollama di laptop dan pastikan modelnya sudah tersedia (`ollama list`). Jangan gunakan host remote untuk konfigurasi ini. Kalau ingin **OpenAI cloud**, tambahkan **hanya di `backend/.env`**:

```dotenv
OPENAI_API_KEY=ISI_API_KEY_ASLI_DI_LOKAL_SAJA
CCFS_AI_OPENAI_MODEL=gpt-4.1-mini
```

Jangan commit/unggah `.env`. `backend/.env.example` yang ditambahkan installer hanya berisi contoh nonrahasia. API cloud dapat menimbulkan biaya sesuai akun providermu.

4. Jalankan backend (terminal 1):

```powershell
cd "D:\Projects\Command Center\command-center\backend"
npm run test:ai
npm run start
```

5. Jalankan frontend (terminal 2):

```powershell
cd "D:\Projects\Command Center\command-center"
npm run build
npm test
npm run lint
npm run dev
```

6. Buka `http://localhost:5173/#/ai-assistant`, login memakai tombol `Account`, lalu pilih provider dan kirim pesan.

## Pengujian penerimaan Phase 5.1

- Provider tanpa konfigurasi ditandai *Unavailable*, bukan dianggap tersambung.
- Dengan Ollama lokal aktif, chat menjawab; ketika Ollama mati muncul error yang bisa ditindaklanjuti.
- Tanpa API key, opsi OpenAI tetap terlihat sebagai belum dikonfigurasi, tanpa key di frontend.
- Login diwajibkan untuk endpoint AI; tanpa login muncul pesan jelas.
- Chat tidak mengirim Tasks, Notes, Projects, atau konfigurasi secara otomatis.
- `npm run test:ai`, `npm run build`, `npm test`, dan `npm run lint` lulus pada mesin pengguna.

## Arsitektur dan keterbatasan keamanan

- Browser -> `/api/sync/ai/*` melalui Vite proxy yang **sudah ada** -> backend Express -> provider yang dipilih.
- Cookie sesi HttpOnly mengikuti Phase 4. Backend memakai origin/CSRF middleware yang sudah ada.
- Ollama hanya boleh diarahkan ke HTTP loopback. Ini sengaja membatasi akses SSRF.
- Rute AI menggunakan limiter dalam memori. Deployment publik memerlukan rate limit terdistribusi, usage quotas, pengendalian biaya, pemeriksaan kebijakan keselamatan, dan TLS sebelum dibuka ke internet.
- Respons cloud tidak disimpan oleh CCFS backend dalam fase ini, namun penyedia cloud mungkin memiliki kebijakan retensi/pemrosesan sendiri.
- Jangan kirim kode rahasia, kredensial perangkat jaringan, atau informasi pribadi sensitif melalui chat AI.
- Data lain pada CCFS tetap lokal-first, tidak dimigrasikan oleh installer ini.
