# BANIDO — Control Nexus

Dashboard dokumentasi laporan dengan navigasi sidebar, halaman login, dan visual anime dusk yang diadaptasi dari aset BASE KILLER VERSE. Tema hitam-hijau neon, Orbitron, dan Share Tech Mono.

## Fitur
- Login username + password dengan autentikasi server dan token sesi.
- Akun awal sesuai permintaan: username `ryztyl`, password `drstd77`.
- Sidebar terpisah: Dashboard, Command Center, Reports & History, API Center, Anime Theme, dan Settings.
- Dashboard statistik dan akses cepat ke modul.
- Form dokumentasi kejadian, tautan bukti, kronologi, catatan internal.
- Penyimpanan persisten ke `data/reports.json`.
- Status laporan, pencarian, filter, edit, hapus, dan deteksi duplikat.
- Tampilan responsif untuk desktop dan ponsel.

## Persyaratan
- Node.js 20 atau lebih baru.

## Menjalankan lokal
```bash
npm start
```
Buka http://127.0.0.1:3000 lalu login dengan akun awal di atas.

## Mengubah kredensial
Untuk deployment publik, jangan gunakan password awal. Atur kredensial kuat melalui environment variable:

Linux/macOS:
```bash
BANIDO_USERNAME='username-baru' BANIDO_PASSWORD='password-kuat-minimal-16-karakter' npm start
```

Windows PowerShell:
```powershell
$env:BANIDO_USERNAME='username-baru'
$env:BANIDO_PASSWORD='password-kuat-minimal-16-karakter'
npm start
```

## Keamanan dan batasan
- Server bind ke `127.0.0.1` secara default.
- Gunakan HTTPS reverse proxy, firewall, dan secret manager sebelum akses publik.
- Jangan commit token, data laporan sensitif, atau file `data/reports.json`.
- BANIDO hanya membantu dokumentasi dan persiapan laporan faktual. Aplikasi tidak mengirim report massal, spam, atau laporan berulang otomatis, dan tidak dapat menjamin akun akan diblokir. Laporan resmi dikirim manual melalui kanal platform terkait.
- API Center menampilkan status backend internal; tidak menyediakan akses ke API privat WhatsApp.

## Struktur
```
.
├── index.html
├── server.js
├── package.json
├── .gitignore
└── data/              # dibuat otomatis
    └── reports.json
```
