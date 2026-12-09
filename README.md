# AmanahZIS – Privacy-First ZISWAF Platform

**AmanahZIS** adalah platform digital pengelolaan **Zakat, Infak, Sedekah, dan Wakaf (ZISWAF)** yang dirancang dengan pendekatan *privacy-by-design* berdasarkan prinsip **Digital Amanah dalam Islam** (*QS. An-Nisa: 58*, *Hifz al-Nafs*, *Hifz al-Irdh*, dan *Larangan Tajassus*).

---

## Fitur Utama

1. **Autentikasi & RBAC Berlapis**
   - Tiga role: **Admin**, **Muzakki**, dan **Mustahik** yang ditegakkan di backend Express.js.
   - Password di-hash menggunakan **bcrypt** (tidak pernah disimpan plaintext).
   - Kewenangan granular `can_view_sensitive` untuk membedakan **Admin Berwenang** dan **Admin Operasional** (*Prinsip Larangan Tajassus*).
2. **Enkripsi Data Sensitif (AES-256-GCM)**
   - Nama lengkap, NIK, nomor telepon, alamat, catatan transaksi, dan kondisi ekonomi mustahik dienkripsi dengan **AES-256-GCM** di layer aplikasi sebelum disimpan ke PostgreSQL.
3. **Anonimisasi & Masking**
   - Statistik publik (`/api/dashboard/public-summary`) hanya menampilkan agregat dana tanpa identitas individu atau kondisi ekonomi mustahik.
   - Daftar pengguna dan transaksi di admin secara default menampilkan alias anonim & nama ter-masking.
4. **Manajemen ZISWAF & Bantuan Mustahik**
   - Pembayaran Zakat, Infak, Sedekah, Wakaf + unduh bukti pembayaran pribadi.
   - Pengajuan bantuan mustahik dengan enkripsi kondisi ekonomi + unggah dokumen pendukung aman (`uploads/` privat, bukan folder publik).
   - Verifikasi, review, dan penyaluran bantuan terstruktur.
5. **Privacy Dashboard**
   - Pengguna dapat melihat data pribadinya yang tersimpan, memahami tujuan penggunaan data, mengekspor salinan data (**JSON**), mengajukan penghapusan/anonimisasi data, serta memantau riwayat akses akun.
6. **Audit Log Immutable**
   - Mencatat setiap aktivitas penting dan secara khusus menandai akses dekripsi data sensitif (`is_sensitive_access = true`).
   - Tidak memiliki endpoint `PUT`/`PATCH`/`DELETE` sehingga tidak dapat dimanipulasi pengguna biasa maupun admin.

---

## Struktur Proyek

```text
c:\ICT_Islam\
├── docker-compose.yml            # PostgreSQL 16 service
├── docs/ARCHITECTURE.md          # Analisis arsitektur, RBAC, dan prinsip Islam
├── backend/
│   ├── .env.example              # Template konfigurasi environment
│   ├── uploads/                  # Penyimpanan privat dokumen pendukung
│   ├── src/
│   │   ├── app.js                # Konfigurasi Express, Helmet, CORS, Rate Limit
│   │   ├── server.js             # Entry point server & inisialisasi DB
│   │   ├── config/               # Konfigurasi env & koneksi PostgreSQL / pg-mem
│   │   ├── db/                   # schema.sql (10 tabel), seed.sql, seed.js
│   │   ├── middleware/           # auth.js (JWT), rbac.js, upload.js (Multer)
│   │   ├── routes/               # auth, dashboard, transactions, assistance, profiles, privacy, admin, audit
│   │   └── utils/                # crypto.js (AES-256-GCM & masking), audit.js, validation.js
│   └── tests/api.test.js         # Pengujian fitur & kontrol keamanan
└── frontend/
    ├── src/
    │   ├── context/AuthContext.jsx
    │   ├── services/api.js
    │   ├── components/           # Layout, StatCard, ZiswafChart, Modal, PrivacyBadge
    │   └── pages/                # 11 halaman aplikasi (Landing, Login, Register, Dashboards, dll.)
```

---

## Prasyarat

- **Node.js** v20+ (diuji pada Node.js v22.12.0) & **npm**
- **PostgreSQL 16** (atau **Docker** untuk menjalankan `docker-compose.yml`)

---

## Cara Instalasi & Menjalankan Secara Lokal

### 1. Siapkan Database PostgreSQL

**Opsi A – Menggunakan Docker Compose (Direkomendasikan):**
```bash
docker compose up -d
```
Skema 10 tabel (`backend/src/db/schema.sql`) akan otomatis dijalankan saat inisialisasi container.

**Opsi B – PostgreSQL Lokal:**
Buat database `amanahzis` beserta user sesuai `backend/.env.example`, lalu jalankan `backend/src/db/schema.sql`.

**Opsi C – Mode Demo Tanpa PostgreSQL Server (`DB_CLIENT=memory`):**
Jika PostgreSQL belum tersedia di mesin lokal, Anda dapat mengatur `DB_CLIENT=memory` di `backend/.env` untuk menjalankan mesin SQL kompatibel PostgreSQL dalam memori (`pg-mem`) dengan skema dan seeder yang sama persis.

### 2. Konfigurasi & Jalankan Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` dan isi `JWT_SECRET` serta `ENCRYPTION_KEY` (harus **64 karakter hex / 32 byte** untuk AES-256-GCM). Anda dapat membuat kunci acak dengan Node.js:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Jalankan server backend:
```bash
npm run dev
```
Backend berjalan di `http://localhost:5000` dan otomatis mengisi data demonstrasi fiktif jika tabel `users` masih kosong.

### 3. Jalankan Frontend

```bash
cd frontend
npm install
npm run dev
```
Frontend berjalan di `http://localhost:5173` (dengan proxy `/api` ke `http://localhost:5000`).

---

## Akun Demonstrasi (Data Fiktif)

Seluruh akun demo menggunakan password: `AmanahDemo#2026`

| Role | Email | Keterangan Hak Akses |
|---|---|---|
| Admin Berwenang | `admin@amanahzis.demo` | Akses penuh + kewenangan dekripsi data sensitif ter-audit |
| Admin Operasional | `staff@amanahzis.demo` | Hanya melihat data ter-masking (`can_view_sensitive = false`) |
| Muzakki 1 | `muzakki1@amanahzis.demo` | Donatur ZISWAF & unduh bukti pembayaran |
| Mustahik 1 | `mustahik1@amanahzis.demo` | Pengaju bantuan & penerima penyaluran terenkripsi |

---

## Pengujian

Jalankan suite pengujian terintegrasi backend (AES-256-GCM, isolasi publik, RBAC, transaksi, pengajuan bantuan + upload, Privacy Dashboard, dan Audit Log immutable):

```bash
cd backend
npm test
```

Verifikasi build produksi frontend:
```bash
cd frontend
npm run build
```

---

## Catatan Keamanan & Batasan Prototype

Untuk transparansi arsitektur, berikut batasan prototype yang memerlukan konfigurasi tambahan sebelum deployment produksi:

1. **Enkripsi At-Rest vs End-to-End Encryption (E2EE)**:
   Aplikasi ini menerapkan **enkripsi layer aplikasi sisi server (AES-256-GCM at-rest)** sebelum data disimpan ke PostgreSQL, **bukan** *zero-knowledge E2EE* dari browser pengguna, karena admin berwenang perlu memverifikasi kelayakan ekonomi mustahik.
2. **HTTPS / TLS**:
   Server lokal berjalan di HTTP. Pada deployment produksi, seluruh lalu lintas wajib dilayani melalui **HTTPS/TLS** (misalnya via Nginx reverse proxy atau Cloudflare).
3. **Manajemen Kunci (KMS)**:
   Kunci `ENCRYPTION_KEY` dan `JWT_SECRET` pada prototype dibaca dari `.env`. Di lingkungan produksi, gunakan KMS/Vault dengan mekanisme rotasi kunci berkala.
4. **Penyimpanan Token Sisi Client**:
   Prototype menyimpan JWT di `sessionStorage` untuk kemudahan integrasi SPA. Untuk hardening produksi, disarankan menggunakan `HttpOnly; Secure; SameSite=Strict` cookie disertai proteksi CSRF.
