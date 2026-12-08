# BANIDO — Offline Control Nexus

BANIDO adalah aplikasi web statis. Tidak memerlukan VPS, domain sendiri, Node.js, Supabase, API key, akun, atau login.

## Cara kerja
- Setiap kali aplikasi dibuka atau halaman dimuat ulang, intro BANIDO diputar dari awal.
- Setelah intro selesai, dashboard terbuka otomatis. Tombol **LEWATI INTRO** juga tersedia.
- Catatan laporan disimpan di `localStorage` pada browser/perangkat yang digunakan.
- Tidak ada server dan tidak ada sinkronisasi antarperangkat.
- Data pada browser/perangkat berbeda tidak tercampur. Namun, orang lain yang memakai browser/profil yang sama pada perangkat yang sama mungkin dapat melihat catatan tersebut.

## Tambahkan video intro
Unggah video pilihanmu dengan nama persis `BANIDO_intro.mp4` ke folder `assets/` sehingga URL file menjadi `/assets/BANIDO_intro.mp4`.

Disarankan MP4 H.264 + AAC agar kompatibel dengan browser Android. Browser sering memblokir autoplay bersuara; video dimulai dalam keadaan mute dan pengunjung dapat menekan **AKTIFKAN SUARA**.

## Publish gratis melalui GitHub Pages
1. Buka repository: https://github.com/reiitejii9-bit/reitejii
2. Unggah `assets/BANIDO_intro.mp4` melalui **Add file → Upload files**.
3. Buka **Settings → Pages**.
4. Pada **Build and deployment**, pilih **Deploy from a branch**.
5. Pilih branch `main` dan folder `/(root)`, lalu tekan **Save**.
6. Tunggu proses publikasi selesai. GitHub Pages akan memberikan alamat publik berbentuk `https://reiitejii9-bit.github.io/reitejii/`.

Tidak perlu menjalankan server atau mengisi environment variables.

## Catatan
- Menghapus data situs/browser dapat menghapus semua catatan lokal. Ekspor atau backup data jika diperlukan sebelum membersihkan browser.
- Jika ingin membuka aplikasi di perangkat lain, data catatan tidak ikut pindah secara otomatis.
- Aplikasi membantu dokumentasi kejadian dan persiapan laporan faktual. Tidak ada fitur report massal, spam, atau pengulangan otomatis untuk memaksa pemblokiran akun.
