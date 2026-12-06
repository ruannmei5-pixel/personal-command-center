# CCFS Account Popup / Login Modal — UI Patch

Membuat tombol Account di header membuka modal autentikasi (login/registrasi), tanpa meninggalkan halaman aktif. Setelah login, modal menampilkan akun, tombol Sync Center, dan logout. Tab Settings > Account & Sync tetap dipakai untuk status sinkronisasi, konflik, dan backup.

## Install — PowerShell

1. Extract ZIP.
2. Buka PowerShell di folder `ccfs-auth-modal-hotfix`.
3. `py install.py "D:\Projects\Command Center\command-center" --check`
4. Bila preflight sukses: `py install.py "D:\Projects\Command Center\command-center"`
5. Dari root CCFS: `npm test`, `npm run lint`, `npm run build`, `npm run dev`.

Backend API perlu berjalan terpisah di port 4320 untuk registrasi dan login. Password akun minimal 6 karakter hanya jika backend `passwordSchema` sudah disetel `.min(6)`. Rahasia `CCFS_PASSWORD_PEPPER` tetap >=32 karakter. Jangan push `.env`, backup, atau password ke GitHub.

## Expected changes

- `src/app/AppShell.jsx` — mount modal global dan aksi header
- `src/components/layout/Header.jsx` — use passed onAccountClick prop
- `src/features/sync/SyncCenterPage.jsx` — logged-out login CTA, auto-refresh on auth change
- `src/features/sync/sync-center.css` — CTA styling
- `src/features/auth/AccountModal.jsx` — dialog, login, register, account session, logout
- `src/features/auth/account-modal.css` — responsive UI

Installer mem-backup kode lama ke direktori `ccfs-account-modal-backup-YYYYMMDD-HHMMSS` dalam root project. Tambahkan `ccfs-*-backup-*/` ke `.gitignore`.

Keamanan: modal menggunakan API autentikasi backend yang sudah ada; tidak menyimpan password di browser storage. Tidak ada Google OAuth atau HoYoverse SSO; desainnya hanya pengalaman UI yang serupa. Sinkronisasi data tetap harus diuji dengan Sync now dan pengujian konflik/restore.
