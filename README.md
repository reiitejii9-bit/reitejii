# BANIDO — Control Nexus

Dashboard dokumentasi laporan dengan navigasi sidebar, tema anime nightscape, dan sistem akun multi-user.

## Fitur
- Pendaftaran publik dan login multi-user.
- Password disimpan sebagai hash scrypt + salt acak.
- Username unik, validasi input, dan pembatasan percobaan login/register.
- Admin dapat melihat daftar pengguna dan mengaktifkan/menonaktifkan akun.
- Setiap pengguna hanya dapat mengelola catatan laporannya sendiri.
- Penyimpanan persisten pada volume `/app/data`.
- Dashboard responsif untuk HP dan komputer.
- Endpoint pemeriksaan server: `GET /healthz`.

## Jalankan lokal (Node.js 20+)
```bash
npm start
```
Buka http://127.0.0.1:3000. Akun admin lokal pertama: `ryztyl` / `drstd77`. Pilih **CREATE ACCOUNT** untuk membuat akun pengguna biasa.

## Publikasikan ke internet dengan VPS + Docker + HTTPS

GitHub menyimpan kode, bukan menjalankan server. Agar BANIDO bisa dibuka publik 24 jam, siapkan VPS Linux yang aktif, domain milikmu, dan DNS domain yang mengarah ke IP publik VPS. Pastikan port TCP 80 dan 443 diizinkan oleh firewall VPS/provider.

1. Install Docker Engine dan Docker Compose plugin pada VPS.
2. Clone repositori:
   ```bash
   git clone https://github.com/reiitejii9-bit/reitejii.git
   cd reitejii
   ```
3. Buat file konfigurasi:
   ```bash
   cp .env.example .env
   nano .env
   ```
4. Ubah `DOMAIN` ke domain sungguhan milikmu. Ganti `BANIDO_ADMIN_PASSWORD` dengan password acak unik minimal 16 karakter. Jangan bagikan atau commit file `.env`.
5. Jalankan:
   ```bash
   docker compose up -d --build
   ```
6. Periksa status:
   ```bash
   docker compose ps
   docker compose logs -f app caddy
   ```
7. Buka `https://DOMAIN-MILIKMU`. Caddy akan meminta dan memperbarui sertifikat HTTPS otomatis setelah DNS dan port 80/443 benar.

Data akun dan laporan disimpan pada Docker volume `banido_data`, sehingga tetap ada saat container diperbarui. Backup volume secara berkala. Jangan hapus volume saat menjalankan pembaruan.

### Catatan admin
- Pada deployment Docker pertama yang memakai volume data baru, akun admin dibuat dari `BANIDO_ADMIN_USERNAME` dan `BANIDO_ADMIN_PASSWORD` di `.env`.
- Password admin wajib disetel dan minimal 16 karakter saat `NODE_ENV=production`.
- Mengubah nilai di `.env` tidak mereset password akun yang sudah tersimpan di volume. Jangan menghapus volume produksi untuk mereset akun karena itu juga menghapus data pengguna/laporan.
- Sesi login tersimpan di memori dan akan berakhir setelah server restart atau 12 jam.

## Deploy tanpa domain?
Untuk uji coba, jalankan lokal di komputer dengan Node.js. Jangan membuka port server langsung ke internet tanpa HTTPS dan pengamanan jaringan. Untuk publikasi, gunakan domain dan reverse proxy HTTPS seperti konfigurasi Caddy di atas.

## Endpoint API
- `POST /api/register` — buat akun.
- `POST /api/login` — login.
- `GET /api/me` — profil akun aktif.
- `POST /api/logout` — akhiri sesi.
- `GET/POST /api/reports` — baca/tambah catatan laporan milik akun.
- `PATCH/DELETE /api/reports/:id` — ubah/hapus catatan milik akun.
- `GET /api/admin/users` — daftar pengguna (admin).
- `PATCH /api/admin/users/:id` — aktif/nonaktif akun.
- `GET /healthz` — health check.

## Keamanan dan batasan
- Gunakan HTTPS, password admin kuat, backup, dan persistent storage.
- Pendaftaran terbuka berarti siapa saja dapat membuat akun. Untuk produksi, pertimbangkan verifikasi email, CAPTCHA, kebijakan privasi, dan pemantauan penyalahgunaan.
- BANIDO membantu dokumentasi kejadian dan persiapan laporan faktual. Aplikasi tidak mengirim report massal, spam, atau laporan berulang otomatis, dan tidak menjamin tindakan moderasi platform.

## Struktur
```
.
├── index.html
├── server.js
├── package.json
├── Dockerfile
├── docker-compose.yml
├── Caddyfile
├── .env.example
└── data/              # volume persisten saat Docker dijalankan
```
