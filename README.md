# BANIDO — Report Command Center

Dashboard dokumentasi laporan dengan tema hitam-merah. BANIDO membantu mencatat kejadian, mengelola bukti berupa tautan, meninjau status, dan mengekspor catatan. Aplikasi **tidak** mengirim laporan massal, tidak mengulang laporan otomatis, dan tidak dapat menjamin akun ditindak atau diblokir. Semua laporan resmi harus dikirim manual oleh pengguna melalui kanal platform yang sesuai dan hanya untuk kejadian yang benar-benar terjadi.

## Fitur

- Dashboard statistik: total, draft, siap dikirim, ditinjau/selesai.
- Form laporan: platform, identitas akun, kategori, kronologi, tautan bukti, catatan internal.
- Penyimpanan persisten ke `data/reports.json` melalui backend Node.js.
- Login password server; token sesi disimpan di sessionStorage browser.
- Status: Draft, Siap dikirim, Terkirim manual, Sedang ditinjau, Selesai, Tidak ditindaklanjuti.
- Pencarian, filter, edit, hapus, dan deteksi catatan duplikat.
- Cetak laporan / simpan PDF melalui dialog print browser.
- Ekspor CSV dan backup JSON.
- Validasi input, batas ukuran request, security headers, dan bind localhost secara default.

## Persyaratan

- Node.js 20 atau lebih baru.
- Tidak membutuhkan database eksternal atau API key pihak ketiga.

## Menjalankan secara lokal

Linux / macOS:
```bash
export BANIDO_PASSWORD='ganti-dengan-password-kuat-minimal-12-karakter'
npm start
```

Windows PowerShell:
```powershell
$env:BANIDO_PASSWORD='ganti-dengan-password-kuat-minimal-12-karakter'
npm start
```

Buka http://127.0.0.1:3000 dan login menggunakan password tersebut. Data tersimpan di `data/reports.json`; folder ini otomatis dibuat dan tidak masuk Git.

## Keamanan dan deployment

- Server hanya bind ke `127.0.0.1` secara default.
- Jangan mengekspos server langsung ke internet. Jika perlu akses jarak jauh, gunakan HTTPS reverse proxy, autentikasi tambahan, firewall, dan backup terenkripsi.
- Untuk bind pada interface lain, set `HOST=0.0.0.0` hanya di lingkungan yang sudah diamankan. Jangan gunakan pengaturan ini pada jaringan publik tanpa perlindungan.
- Atur `BANIDO_PASSWORD` melalui environment variable / secret manager. Jangan commit password, token, bukti sensitif, atau file `data/reports.json`.
- Bukti disimpan sebagai tautan; aplikasi tidak mengunggah file bukti. Pastikan tautan tidak membuka data pribadi ke publik.
- Ganti password server secara berkala dan simpan backup JSON di lokasi aman.

## Alur kerja

1. Catat kejadian dan identitas akun yang relevan.
2. Tulis kronologi faktual dan sertakan tautan bukti yang sah.
3. Simpan sebagai Draft.
4. Tinjau ulang, lalu ubah status menjadi Siap dikirim.
5. Kirim satu laporan yang akurat secara manual melalui kanal resmi platform.
6. Setelah benar-benar dikirim, ubah status menjadi Terkirim manual; perbarui ke Sedang ditinjau atau Selesai sesuai respons nyata.

Status dalam dashboard adalah catatan pengguna, bukan konfirmasi dari WhatsApp/platform lain.

## Pemeriksaan dasar

```bash
node --version
npm start
```

Lalu login, buat satu catatan uji, refresh browser, dan pastikan catatan masih muncul. Uji juga ekspor CSV/JSON dan fungsi cetak.

## Struktur

```
.
├── index.html
├── server.js
├── package.json
├── .gitignore
└── data/              # dibuat otomatis; tidak di-commit
    └── reports.json
```
