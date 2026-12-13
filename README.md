# AmanahZIS – Platform ZISWAF Berbasis Privasi

**AmanahZIS** adalah aplikasi web pengelolaan **Zakat, Infak, Sedekah, dan Wakaf (ZISWAF)** yang dirancang dengan pendekatan *privacy-by-design* berdasarkan prinsip **Digital Amanah dalam Islam** (*QS. An-Nisa: 58*, *Hifz al-Nafs*, *Hifz al-Irdh*, dan *Larangan Tajassus*).

---

## Fitur Utama

1. **Autentikasi & Kontrol Akses Berbasis Peran (RBAC)**
   - Tiga peran: **Admin**, **Muzakki**, dan **Mustahik** yang ditegakkan penuh di backend Express.js.
   - Password di-hash menggunakan **bcrypt** (tidak pernah disimpan plaintext).
   - Kewenangan granular `can_view_sensitive` untuk membedakan **Admin Berwenang** dan **Admin Operasional** (*Prinsip Larangan Tajassus*).
2. **Enkripsi Data Sensitif (AES-256-GCM)**
   - Nama lengkap, NIK, nomor telepon, alamat, catatan transaksi, dan kondisi ekonomi mustahik dienkripsi dengan **AES-256-GCM** sebelum disimpan ke PostgreSQL.
3. **22 Program ZISWAF Muzakki & Kalkulator Zakat Interaktif**
   - Mencakup program lengkap Zakat (Penghasilan, Maal, Fitrah, Emas & Perak, Perniagaan, Pertanian & Peternakan, Fidyah), Infak, Sedekah, dan Wakaf, plus manajemen program oleh Admin.
   - **Kalkulator Zakat (2,5%)** untuk Zakat Penghasilan dan Zakat Maal terhadap **Nisab 85 gram emas** dengan tombol pengisian otomatis ke form pembayaran.
   - Input nominal auto-format ribuan (`id-ID`) + *quick-select* nominal serta **Bukti Pembayaran Resmi** dengan toggle privasi (*"Tampilkan Nama Lengkap pada Bukti"*, bawaan nonaktif).
4. **8 Program Penyaluran Bantuan Mustahik & Verifikasi Kas Syariah**
   - Daftar khusus 8 program bantuan (*Pendidikan & Beasiswa, Pangan & Kebutuhan Pokok, Kesehatan Darurat, Modal UMKM, Gharimin, Tanggap Bencana, Ibnu Sabil, Air Bersih & Sanitasi*) dilengkapi pilihan **Kategori Asnaf** dan *custom dropzone* unggah dokumen privat.
   - **Modal Verifikasi & Sumber Kas Syariah (Admin)** dengan tampilan **Saldo Tersedia real-time** per kas (*Dana Zakat, Dana Infak, Dana Sedekah, Wakaf Produktif*), peringatan kepatuhan syariah otomatis, dan validasi kecukupan saldo agar kas tidak minus.
   - Saldo di Dasbor Admin, Halaman Utama, Grafik, dan Modal otomatis sinkron dan berkurang saat dana disalurkan, dengan pencatatan waktu real-time **WIB** (`Asia/Jakarta`).
5. **Dasbor Privasi & Log Audit Permanen**
   - Pengguna dapat melihat data pribadi tersimpan, mengekspor data (**JSON**), mengajukan penghapusan/anonimisasi PII, dan memantau riwayat akses akun.
   - Log Audit mencatat aktivitas penting serta setiap akses dekripsi data sensitif secara **immutable** (*read-only*).

---

## Prasyarat

Pastikan perangkat Anda sudah terpasang:
- **Git**
- **Node.js v20+** (disarankan v22 LTS) & **npm**
- **Docker Desktop** *(untuk menjalankan PostgreSQL 16 secara otomatis)* — atau **PostgreSQL 16 lokal**

Cek kesiapan di terminal (PowerShell / Bash):
```bash
node -v
npm -v
docker --version
```

---

## Panduan Instalasi Lengkap (Dari Clone Sampai Jalan Semua)

### Langkah 1: Clone Repository
```bash
git clone https://github.com/Daapputra/AmanahZIS.git
cd AmanahZIS
```

---

### Langkah 2: Install Dependensi Backend & Frontend

**Install dependensi Backend:**
```bash
cd backend
npm install
```

**Install dependensi Frontend:**
```bash
cd ../frontend
npm install
cd ..
```

---

### Langkah 3: Siapkan Database PostgreSQL

Pilih salah satu dari 3 opsi berikut:

#### Opsi A — Docker Desktop (Direkomendasikan, Paling Praktis)
1. Buka aplikasi **Docker Desktop** dan tunggu sampai statusnya **Running**.
2. Jalankan perintah berikut dari folder root `AmanahZIS`:
   ```bash
   docker compose up -d
   ```
3. Pastikan container `amanahzis_postgres` berjalan di port `5432`:
   ```bash
   docker ps
   ```
   *(Skema 10 tabel pada `backend/src/db/schema.sql` otomatis dibuat saat container pertama kali berjalan).*

#### Opsi B — PostgreSQL Lokal (Tanpa Docker)
1. Buat user dan database PostgreSQL:
   ```sql
   CREATE USER amanahzis_user WITH PASSWORD 'amanahzis_dev_password';
   CREATE DATABASE amanahzis OWNER amanahzis_user;
   ```
2. Pastikan service PostgreSQL berjalan di `localhost:5432`.

#### Opsi C — Mode Demo Tanpa PostgreSQL (`DB_CLIENT=memory`)
Jika belum memasang Docker maupun PostgreSQL, Anda tetap bisa menjalankan seluruh fitur dengan mengubah `DB_CLIENT=memory` pada `backend/.env` di Langkah 4 (menggunakan mesin SQL kompatibel PostgreSQL dalam memori `pg-mem`).

---

### Langkah 4: Buat File Konfigurasi `backend/.env`

File `.env` tidak ikut disimpan di Git demi keamanan. Buat file `backend/.env` dengan cara berikut:

#### Cara Cepat di Windows PowerShell (Otomatis Membuat Kunci Acak Aman):
Jalankan blok perintah ini dari root folder proyek:
```powershell
$jwt = node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
$enc = node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

@"
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173

DB_CLIENT=postgres
DATABASE_URL=postgresql://amanahzis_user:amanahzis_dev_password@localhost:5432/amanahzis

JWT_SECRET=$jwt
JWT_EXPIRES_IN=8h
ENCRYPTION_KEY=$enc
"@ | Set-Content -Path backend\.env -Encoding UTF8
```

#### Cara Manual (Windows / macOS / Linux):
1. Salin template:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Buat 2 kunci acak 64 karakter hex dengan Node.js:
   ```bash
   node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(32).toString('hex')); console.log('ENCRYPTION_KEY=' + require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Buka `backend/.env` dan ganti nilai `JWT_SECRET` serta `ENCRYPTION_KEY` (wajib tepat **64 karakter hex / 32 byte** untuk AES-256-GCM, dan pastikan `JWT_EXPIRES_IN=8h` berada di barisnya sendiri).
   *(Jika memakai Opsi C tanpa PostgreSQL, ubah `DB_CLIENT=postgres` menjadi `DB_CLIENT=memory`).*

---

### Langkah 5: Jalankan Backend & Frontend (2 Terminal Berbeda)

Anda harus menjalankan **2 terminal secara bersamaan** dan membiarkan keduanya tetap terbuka selama menggunakan aplikasi.

#### Terminal 1 — Jalankan Backend API (`http://localhost:5000`)
```bash
cd backend
npm run dev
```
Jika berhasil, akan tampil:
```text
AmanahZIS Backend berjalan di http://localhost:5000 (DB Mode: postgres)
```
*(Saat pertama kali menyala, sistem otomatis menjalankan migrasi kolom, menyinkronkan 22 program ZISWAF, dan mengisi akun demonstrasi fiktif).*

#### Terminal 2 — Jalankan Frontend React (`http://localhost:5173`)
Buka terminal baru, lalu jalankan:
```bash
cd frontend
npm run dev
```
Jika berhasil, akan tampil URL lokal **`http://localhost:5173`**.

---

### Langkah 6: Verifikasi Semua Berjalan Normal

1. **Cek Health Backend:** Buka `http://localhost:5000/api/health` di browser. Hasil yang benar:
   ```json
   {"status":"ok","service":"AmanahZIS API","dbMode":"postgres","encryption":"AES-256-GCM"}
   ```
2. **Buka Aplikasi Web:** Kunjungi **`http://localhost:5173`**.
3. **Coba Login Cepat:** Klik **Masuk** → pilih salah satu **Akun Demonstrasi Cepat** di bawah form login (password semua akun demo: **`AmanahDemo#2026`**):

| Peran | Email | Hak Akses |
|---|---|---|
| Admin Berwenang | `admin@amanahzis.demo` | Akses penuh, verifikasi transaksi, sumber kas syariah, dekripsi data sensitif ter-audit, & Log Audit |
| Admin Operasional | `staff@amanahzis.demo` | Hanya melihat data tersamar (`can_view_sensitive = false`), ditolak (`403`) saat mencoba dekripsi |
| Muzakki 1 | `muzakki1@amanahzis.demo` | Kalkulator Zakat, bayar 22 program ZISWAF, riwayat pribadi, unduh bukti bayar anonim, & Dasbor Privasi |
| Mustahik 1 | `mustahik1@amanahzis.demo` | Ajukan 8 program bantuan, isi kondisi ekonomi terenkripsi, unggah dokumen, & pantau riwayat pengajuan |

---

## Pengujian Otomatis & Build Produksi

**Jalankan seluruh 10 suite pengujian backend** (AES-256-GCM, isolasi data publik, RBAC, 22 program ZISWAF, 8 program bantuan Mustahik, validasi saldo kas syariah, Dasbor Privasi, dan immutabilitas Log Audit):
```bash
cd backend
npm test
```

**Verifikasi build produksi frontend:**
```bash
cd frontend
npm run build
```

---

## Troubleshooting Umum

| Masalah | Penyebab | Solusi |
|---|---|---|
| `[vite] http proxy error: ECONNREFUSED ::1:5000` | Server backend belum menyala atau terminal backend tertutup. | Jalankan ulang `cd backend` → `npm run dev` dan pastikan tetap terbuka. |
| `Terjadi kesalahan saat login` (HTTP 500) | Nilai `JWT_EXPIRES_IN` atau `ENCRYPTION_KEY` di `backend/.env` salah format / berubah setelah seeding. | Pastikan `JWT_EXPIRES_IN=8h` dan `ENCRYPTION_KEY` tepat 64 karakter hex, lalu restart backend. |
| `ECONNREFUSED 127.0.0.1:5432` saat start backend | Docker Desktop / PostgreSQL belum aktif. | Buka Docker Desktop dan jalankan `docker compose up -d`, atau ubah `DB_CLIENT=memory` di `backend/.env`. |

---

## Catatan Keamanan & Batasan Prototype

1. **Enkripsi At-Rest vs E2EE:** Aplikasi menerapkan **server-side application-layer encryption (AES-256-GCM at-rest)** sebelum disimpan ke PostgreSQL (bukan *zero-knowledge E2EE* dari browser), agar Admin berwenang dapat memverifikasi kelayakan ekonomi mustahik dengan pencatatan Audit Log.
2. **HTTPS / TLS:** Server lokal berjalan di HTTP; pada deployment produksi wajib berada di balik **HTTPS/TLS** (misalnya Nginx / Cloudflare).
3. **Manajemen Kunci & Token:** Pada produksi, gunakan KMS/Vault untuk rotasi `ENCRYPTION_KEY` & `JWT_SECRET` serta pertimbangkan `HttpOnly; Secure; SameSite=Strict` cookie + proteksi CSRF untuk sesi SPA.
