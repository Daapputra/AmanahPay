-- Seed data referensi roles & kategori ZISWAF
INSERT INTO roles (name, description) VALUES
  ('admin', 'Pengelola lembaga ZISWAF dengan kontrol verifikasi, penyaluran, dan audit'),
  ('muzakki', 'Donatur / pembayar zakat, infak, sedekah, dan wakaf'),
  ('mustahik', 'Penerima manfaat zakat yang berhak berdasarkan 8 asnaf')
ON CONFLICT (name) DO NOTHING;

INSERT INTO zakat_categories (code, name, ziswaf_type, description) VALUES
  ('ZKT-MAAL', 'Zakat Maal (Harta)', 'zakat', 'Zakat atas harta simpanan, emas, perdagangan, atau aset produktif yang memenuhi nisab & haul.'),
  ('ZKT-PENGHASILAN', 'Zakat Penghasilan', 'zakat', 'Zakat profesi dari pendapatan rutin bulanan sesuai ketentuan syariah.'),
  ('ZKT-FITRAH', 'Zakat Fitrah', 'zakat', 'Zakat jiwa yang wajib ditunaikan setiap muslim menjelang Idul Fitri.'),
  ('INF-PENDIDIKAN', 'Infak Beasiswa Pendidikan', 'infak', 'Dana infak terikat untuk membantu biaya pendidikan anak keluarga prasejahtera.'),
  ('SDK-PANGAN', 'Sedekah Pangan & Kesehatan', 'sedekah', 'Dana sedekah umum untuk kebutuhan pangan pokok dan layanan kesehatan darurat.'),
  ('WKF-PRODUKTIF', 'Wakaf Produktif UMKM', 'wakaf', 'Wakaf tunai yang dikelola secara produktif untuk pemberdayaan ekonomi umat.')
ON CONFLICT (code) DO NOTHING;
