# BANIDO — Control Nexus

BANIDO adalah dashboard dokumentasi kasus dengan tema gelap merah. Aplikasi dibuka tanpa halaman login: pengunjung melihat intro, lalu masuk ke dashboard dengan sesi tamu terpisah. Setiap sesi hanya dapat membaca dan mengubah catatan laporannya sendiri.

## Fitur
- Intro video BANIDO (MP4) dengan tombol lewati dan kontrol suara.
- Mode tamu tanpa registrasi atau login.
- Satu sesi tamu terisolasi untuk setiap tab/browser session; token disimpan di sessionStorage.
- Laporan dibatasi di server berdasarkan user_id sesi aktif.
- Backend Node.js dan Supabase PostgreSQL.
- Pembatasan percobaan pembuatan sesi tamu.
- Endpoint pemeriksaan server: GET /healthz.

## 1. Supabase
1. Buat project di https://supabase.com/.
2. Buka SQL Editor.
3. Jalankan seluruh isi `supabase/schema.sql`.
4. Di Project Settings → API, salin Project URL dan service-role secret key.
5. Simpan kedua nilai hanya di environment variables hosting. Jangan masukkan service-role key ke HTML, APK, atau GitHub.

## 2. Tambahkan video intro
Unggah file MP4 intro ke folder `assets/` dengan nama persis:
`assets/BANIDO_intro.mp4`

Video harus dapat diputar di browser Android (H.264 video + AAC audio disarankan). Jika file belum tersedia atau gagal dimuat, aplikasi otomatis melewati intro dan membuka dashboard.

Catatan: konektor GitHub yang digunakan untuk mengubah kode hanya menerima file teks. Untuk MP4, unggah lewat halaman GitHub di browser:
1. Buka https://github.com/reiitejii9-bit/reitejii
2. Pilih **Add file → Upload files**.
3. Buat/pilih folder `assets` dan pilih `BANIDO_intro.mp4`.
4. Commit ke branch `main`.

## 3. Deploy ke Render
1. Hubungkan repository `reiitejii9-bit/reitejii` ke Render sebagai Web Service dengan runtime Docker.
2. Atur environment variables:
   - `NODE_ENV=production`
   - `HOST=0.0.0.0`
   - `PORT=3000`
   - `BANIDO_ADMIN_USERNAME=ryztyl`
   - `BANIDO_ADMIN_PASSWORD` = password acak unik minimal 16 karakter
   - `SUPABASE_URL` = Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = service-role secret key
3. Deploy. Render memberikan URL publik `onrender.com`.

Jangan pernah commit file `.env` atau secret key.

## Jalankan lokal (Node.js 20+)
Salin `.env.example` menjadi `.env`, isi variabel Supabase dan password admin, lalu jalankan:

```bash
npm install
npm start
```

Buka http://127.0.0.1:3000.

## Privasi sesi tamu
- Server membuat identitas acak untuk setiap sesi tamu; tidak ada akun atau password yang perlu diisi pengunjung.
- Semua operasi laporan memakai user_id dari token sesi di server. Pengunjung tidak dapat memilih user_id sendiri.
- Token sesi aktif maksimal 12 jam dan disimpan di sessionStorage. Menutup tab dapat mengakhiri akses sesi.
- Data tamu disimpan pada database sampai dihapus. Sesi tamu yang kedaluwarsa tidak otomatis menghapus catatan.
- Gunakan HTTPS untuk deployment publik dan lakukan backup database.

## Endpoint
- `POST /api/guest-session` — membuat sesi tamu.
- `GET /api/me` — profil sesi aktif.
- `GET/POST /api/reports` — baca/tambah catatan milik sesi aktif.
- `PATCH/DELETE /api/reports/:id` — ubah/hapus catatan milik sesi aktif.
- `GET /healthz` — health check.

BANIDO membantu dokumentasi kejadian dan persiapan laporan faktual. Aplikasi tidak mengirim laporan massal, spam, atau laporan berulang otomatis, dan tidak menjamin tindakan moderasi platform.
