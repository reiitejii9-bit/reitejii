# BANIDO — Control Nexus

Dashboard dokumentasi laporan dengan navigasi sidebar, tema anime nightscape dari aset base, dan sistem akun multi-user.

## Fitur
- Pendaftaran publik: siapa saja dapat membuat akun.
- Login per pengguna dengan sesi bearer token.
- Password disimpan sebagai hash scrypt + salt acak; tidak disimpan sebagai teks biasa.
- Username unik, validasi input, dan pembatasan percobaan login/register.
- Akun admin awal: username `ryztyl`, password `drstd77`.
- Admin dapat melihat daftar pengguna dan mengaktifkan/menonaktifkan akun.
- Setiap pengguna hanya dapat melihat, membuat, mengubah, dan menghapus catatan laporannya sendiri.
- Penyimpanan pengguna dan laporan persisten di `data/users.json` dan `data/reports.json`.
- Dashboard, Command Center, Reports & History, API Center, Anime Theme, dan Settings.
- Responsive untuk desktop dan ponsel.

## Persyaratan
- Node.js 20 atau lebih baru.
- Tidak memerlukan dependency eksternal.

## Menjalankan lokal
```bash
npm start
```
Buka http://127.0.0.1:3000. Gunakan login admin atau pilih **CREATE ACCOUNT** untuk mendaftar sebagai pengguna baru.

## Kredensial admin untuk deployment
Akun admin awal dibuat otomatis pada startup pertama jika belum ada. Untuk deployment publik, segera ganti password default melalui environment variable sebelum menjalankan server.

Linux/macOS:
```bash
BANIDO_ADMIN_USERNAME='admin-baru' BANIDO_ADMIN_PASSWORD='password-kuat-minimal-16-karakter' npm start
```

Windows PowerShell:
```powershell
$env:BANIDO_ADMIN_USERNAME='admin-baru'
$env:BANIDO_ADMIN_PASSWORD='password-kuat-minimal-16-karakter'
npm start
```

Jika akun admin sudah pernah dibuat, perubahan environment variable tidak akan mengubah password akun yang sudah tersimpan. Buat prosedur reset admin yang aman sebelum deployment jika dibutuhkan.

## Catatan deployment publik
- Server bind ke `127.0.0.1` secara default. Gunakan HTTPS reverse proxy sebelum akses internet.
- Atur `HOST=127.0.0.1` di belakang reverse proxy; jangan expose port Node langsung ke internet.
- Simpan folder `data/` pada persistent volume dan buat backup berkala.
- Jangan commit `.env`, `data/users.json`, `data/reports.json`, token, atau bukti sensitif.
- Sesi disimpan di memori server dan akan berakhir saat server restart atau setelah 12 jam.
- Admin utama tidak dapat dinonaktifkan melalui panel pengguna.
- Pendaftaran terbuka berarti siapa saja dapat membuat akun. Untuk produksi, pertimbangkan verifikasi email, CAPTCHA, kebijakan privasi, dan pemantauan penyalahgunaan.
- BANIDO hanya membantu dokumentasi kejadian dan persiapan laporan faktual. Aplikasi tidak mengirim report massal, spam, atau laporan berulang otomatis, dan tidak menjamin tindakan moderasi platform.

## Endpoint API
- `POST /api/register` — buat akun publik.
- `POST /api/login` — login.
- `GET /api/me` — profil akun aktif.
- `POST /api/logout` — akhiri sesi.
- `GET/POST /api/reports` — baca/tambah catatan milik akun.
- `PATCH/DELETE /api/reports/:id` — ubah/hapus catatan milik akun.
- `GET /api/admin/users` — daftar pengguna (admin).
- `PATCH /api/admin/users/:id` — aktif/nonaktif akun (admin).

## Struktur
```
.
├── index.html
├── server.js
├── package.json
├── .gitignore
└── data/              # dibuat otomatis, jangan commit
    ├── users.json
    └── reports.json
```
