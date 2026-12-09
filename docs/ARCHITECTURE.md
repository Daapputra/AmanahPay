# Arsitektur Sistem AmanahZIS – Privacy-First ZISWAF Platform

## 1. Analisis Kebutuhan & Prinsip Digital Amanah
AmanahZIS adalah platform pengelolaan Zakat, Infak, Sedekah, dan Wakaf (ZISWAF) berbasis web yang menempatkan perlindungan data pribadi sebagai prinsip utama sesuai nilai Islam (*Digital Amanah*):
- **QS. An-Nisa ayat 58**: Amanah dalam mengelola dana umat dan data pribadi pemilik hak.
- **Hifz al-Nafs**: Melindungi keselamatan dan kerentanan sosial/ekonomi mustahik maupun keselamatan muzakki.
- **Hifz al-Irdh**: Menjaga kehormatan serta martabat mustahik dengan menyembunyikan kondisi kemiskinan/ekonominya dari publik.
- **Prinsip Digital Amanah**: Data pribadi adalah titipan yang harus diamankan secara teknis (enkripsi, hashing, minimalisasi data).
- **Larangan Tajassus**: Mencegah pengintaian atau akses tanpa hak terhadap informasi pribadi melalui RBAC ketat dan Audit Log akses data sensitif.

## 2. Arsitektur Aplikasi (3-Tier Modular)
1. **Presentation Layer (`frontend/`)**: React.js + Vite + Tailwind CSS + Lucide React. Melakukan routing berbasis role, masking visual, serta berkomunikasi melalui REST API terautentikasi JWT.
2. **Application & Security Layer (`backend/`)**: Node.js + Express.js.
   - Autentikasi JWT + `bcrypt` password hashing.
   - Enkripsi aplikasi **AES-256-GCM** (`crypto` built-in) sebelum menyimpan data sensitif ke database.
   - Middleware RBAC (`admin`, `muzakki`, `mustahik`) + flag kewenangan khusus `can_view_sensitive` untuk Admin.
   - Audit Trail permanen (`audit_logs`) untuk setiap aksi penting dan dekripsi data sensitif.
   - Validasi & sanitasi input + parameterized SQL queries.
3. **Data Layer (`PostgreSQL`)**: 10 tabel relasional dengan foreign key (`roles`, `users`, `muzakki_profiles`, `mustahik_profiles`, `zakat_categories`, `transactions`, `assistance_applications`, `distributions`, `privacy_requests`, `audit_logs`).

## 3. Matriks RBAC & Akses Data Sensitif
| Fitur / Endpoint | Publik | Muzakki | Mustahik | Admin (`can_view_sensitive=false`) | Admin (`can_view_sensitive=true`) |
|---|---|---|---|---|---|
| Statistik ZISWAF Agregat | Ya (Anonim) | Ya (Anonim) | Ya (Anonim) | Ya | Ya |
| Transaksi ZISWAF Pribadi & Bukti Bayar | Tidak | Ya (Milik Sendiri) | Tidak | Semua (Nama Ter-masking) | Semua |
| Pengajuan Bantuan & Dokumen | Tidak | Tidak | Ya (Milik Sendiri) | Status & Kategori (Ter-masking) | Verifikasi + Dekripsi Ter-audit |
| Data Sensitif (NIK, Alamat, Kondisi Ekonomi) | Tidak | Milik Sendiri | Milik Sendiri | Ditolak (`403`) | Diizinkan + Wajib Tercatat di Audit Log |
| Manajemen Hak Akses Pengguna | Tidak | Tidak | Tidak | Tidak (`403`) | Ya |
| Audit Log Sistem | Tidak | Aktivitas Sendiri | Aktivitas Sendiri | Baca Saja | Baca Saja |
| Ekspor & Hapus Data Pribadi (Privacy Dashboard) | Tidak | Ya (Milik Sendiri) | Ya (Milik Sendiri) | Memproses Permintaan | Memproses Permintaan |

## 4. Batasan Prototype
- Kunci enkripsi aplikasi (`ENCRYPTION_KEY`) dan `JWT_SECRET` dimuat dari environment variable `.env`; pada produksi wajib dikelola via KMS/Vault dan rotasi kunci berkala.
- Pengiriman data transport wajib menggunakan TLS/HTTPS di reverse proxy (Nginx/Cloudflare) pada deployment produksi; server lokal berjalan di HTTP.
- Enkripsi yang diterapkan adalah **server-side application-layer encryption (AES-256-GCM at-rest)**, bukan end-to-end encryption (E2EE) zero-knowledge dari sisi browser, karena Admin berwenang perlu memverifikasi dokumen dan kondisi ekonomi mustahik.
- Penyimpanan JWT di sisi client menggunakan `sessionStorage`/`localStorage` pada prototype ini; untuk produksi disarankan `HttpOnly; Secure; SameSite=Strict` cookie dengan proteksi CSRF.
