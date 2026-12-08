# BANIDO — Control Nexus

Dashboard dokumentasi kasus multi-user. Penyimpanan akun dan laporan menggunakan Supabase PostgreSQL; password di-hash di server menggunakan scrypt.

## Fitur
- Registrasi publik dan login multi-user.
- Username unik dan password hash + salt acak.
- Admin dapat melihat pengguna dan mengaktifkan/menonaktifkan akun.
- Setiap pengguna hanya dapat melihat dan mengelola laporan miliknya.
- Supabase PostgreSQL untuk penyimpanan persisten.
- Endpoint pemeriksaan server: `GET /healthz`.

## 1. Siapkan Supabase (gratis sesuai kuota paket)
1. Buat project di https://supabase.com/.
2. Buka **SQL Editor** pada project.
3. Buka file `supabase/schema.sql` dari repositori ini, salin seluruh isinya, lalu jalankan di SQL Editor.
4. Buka **Project Settings → API**. Salin **Project URL** dan **service_role secret key** (pada UI baru bisa bernama secret key).
5. Jangan pernah menaruh service role key di `index.html`, GitHub, atau membagikannya. Key ini hanya untuk environment variable server.

## 2. Deploy backend ke Render
1. Buat akun di https://render.com/ dan hubungkan GitHub.
2. Buat **New → Web Service**, pilih repo `reiitejii9-bit/reitejii`.
3. Pilih runtime **Docker** (repo menyediakan Dockerfile).
4. Tambahkan environment variables:
   - `NODE_ENV` = `production`
   - `HOST` = `0.0.0.0`
   - `PORT` = `3000`
   - `BANIDO_ADMIN_USERNAME` = `ryztyl`
   - `BANIDO_ADMIN_PASSWORD` = password unik acak minimal 16 karakter
   - `SUPABASE_URL` = Project URL dari Supabase
   - `SUPABASE_SERVICE_ROLE_KEY` = service role secret key dari Supabase
5. Deploy. Render akan memberikan alamat `onrender.com`.

Jangan menambahkan service_role key ke file yang di-commit. Simpan hanya di Environment pada dashboard hosting.

## Jalankan lokal (Node.js 20+)
Salin `.env.example` menjadi `.env`, isi variabel Supabase dan password admin, lalu:
```bash
npm install
npm start
``
Buka http://127.0.0.1:3000.

## Catatan penting
- Saat startup pertama, server membuat akun admin dari `BANIDO_ADMIN_USERNAME` dan `BANIDO_ADMIN_PASSWORD`. Jika username itu sudah ada, role-nya dipastikan admin dan password yang sudah tersimpan tidak di-reset.
- Sesi berada di memori server selama 12 jam dan berakhir ketika server restart.
- Paket hosting gratis dapat membuat service tidur. Database tetap berada di Supabase.
- File `data/users.json` dan `data/reports.json` versi lama tidak otomatis dipindahkan. Jika ada data lama yang perlu dipertahankan, ekspor dan migrasikan secara terpisah sebelum menghapus penyimpanan lama.
- Aktifkan backup sesuai kebutuhan dan jangan bagikan secret key.

## Endpoint API
- `POST /api/register`, `POST /api/login`
- `GET /api/me`, `POST /api/logout`
- `GET/POST /api/reports`
- `PATCH/DELETE /api/reports/:id`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id`
- `GET /healthz`

BANIDO membantu dokumentasi kejadian dan persiapan laporan faktual. Aplikasi tidak mengirim laporan massal, spam, atau laporan berulang otomatis, dan tidak menjamin tindakan moderasi platform.
