# CCFS Maintenance 3.6.5 — Corrective Core Hotfix

Berdasarkan test-results-new.txt: 150 tests, 141 pass, 9 fail.

Perbaikan hanya menyasar kode sumber (bukan file test atau data browser):
- VLSM LAN/point-to-point dan validasi subnet
- Topology path: interface down tidak boleh dianggap koneksi aktif; output menyebut NOT ICMP
- Calendar event fields aman dalam normalisasi & backup (description, project, repeat, repeatUntil, reminder)
- Backup mencakup cc-widgets
- Input VLSM menerima kolom ketiga LAN/PTP bila UI masih versi sebelumnya

## Instalasi Windows

1. Ekstrak ZIP.
2. Buka PowerShell di folder ekstraksi.
3. Periksa kompatibilitas terlebih dulu:

    py install.py "D:\Projects\Command Center\command-center" --check

4. Terapkan:

    py install.py "D:\Projects\Command Center\command-center"

5. Verifikasi:

    cd "D:\Projects\Command Center\command-center"
    npm test
    npm run lint
    npm run build
    py scripts/audit.py "D:\Projects\Command Center\command-center"

Installer menyimpan cadangan kode di folder ccfs-hotfix-365-backup-* dalam root proyek, tidak mengubah localStorage/IndexedDB, topologies, agent/targets.json, dan tidak menghapus file test.

Jika preflight --check gagal, jangan paksa memasang: file lokal mungkin berbeda dari versi yang ditinjau.
