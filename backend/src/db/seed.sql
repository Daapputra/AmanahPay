-- Seed data referensi roles & 22 program/kategori ZISWAF profesional
INSERT INTO roles (name, description) VALUES
  ('admin', 'Pengelola lembaga ZISWAF dengan kontrol verifikasi, penyaluran, dan audit'),
  ('muzakki', 'Muzakki yang menunaikan zakat, infak, sedekah, dan wakaf'),
  ('mustahik', 'Mustahik yang berhak atas penyaluran zakat berdasarkan 8 asnaf')
ON CONFLICT (name) DO NOTHING;

INSERT INTO zakat_categories (code, name, ziswaf_type, description) VALUES
  -- ZAKAT (7 Program)
  ('ZKT-PENGHASILAN', 'Zakat Penghasilan (Profesi)', 'zakat', 'Zakat profesi atas pendapatan gaji, honorarium, atau jasa keahlian yang mencapai nisab.'),
  ('ZKT-MAAL', 'Zakat Maal (Harta & Tabungan)', 'zakat', 'Zakat atas harta simpanan, tabungan, deposito, atau surat berharga yang memenuhi nisab & haul.'),
  ('ZKT-FITRAH', 'Zakat Fitrah', 'zakat', 'Zakat jiwa yang wajib ditunaikan setiap muslim menjelang Idul Fitri untuk menyucikan jiwa.'),
  ('ZKT-EMAS', 'Zakat Emas & Perak', 'zakat', 'Zakat atas kepemilikan logam mulia emas dan perak yang telah mencapai nisab 85 gram emas dan haul 1 tahun.'),
  ('ZKT-NIAGA', 'Zakat Perniagaan', 'zakat', 'Zakat atas aset usaha perdagangan, inventori barang dagangan, dan piutang lancar usaha.'),
  ('ZKT-PERTANIAN', 'Zakat Pertanian & Peternakan', 'zakat', 'Zakat hasil panen pertanian, perkebunan, serta hewan ternak sesuai ketentuan nisab syariah.'),
  ('ZKT-FIDYAH', 'Fidyah', 'zakat', 'Pengganti kewajiban puasa Ramadhan bagi muslim yang uzur syar''i permanen berupa memberi makan fakir miskin.'),

  -- INFAK (5 Program)
  ('INF-PENDIDIKAN', 'Infak Pendidikan & Beasiswa', 'infak', 'Dana infak terikat untuk beasiswa sekolah, kuliah, dan perlengkapan belajar anak yatim & dhuafa.'),
  ('INF-MASJID', 'Infak Pembangunan & Renovasi Masjid', 'infak', 'Dukungan dana infak untuk pembangunan, pemugaran, dan sarana ibadah masjid/mushola.'),
  ('INF-KESEHATAN', 'Infak Kesehatan & Klinik Dhuafa', 'infak', 'Layanan pengobatan gratis, ambulans umat, dan bantuan biaya medis keluarga prasejahtera.'),
  ('INF-DAKWAH', 'Infak Operasional Dakwah & Yatim', 'infak', 'Pembinaan yatim piatu, pengiriman dai pelosok, dan pemberdayaan literasi Al-Qur''an.'),
  ('INF-UMUM', 'Infak Umum', 'infak', 'Dana infak tidak terikat untuk disalurkan ke program kemaslahatan umat paling prioritas.'),

  -- SEDEKAH (5 Program)
  ('SDK-PANGAN', 'Sedekah Pangan & Jumat Berkah', 'sedekah', 'Distribusi paket sembako keluarga prasejahtera dan hidangan siap saji Jumat Berkah.'),
  ('SDK-BENCANA', 'Sedekah Tanggap Bencana & Kemanusiaan', 'sedekah', 'Bantuan darurat logistik, evakuasi, dan pemulihan pascabencana alam maupun krisis kemanusiaan.'),
  ('SDK-AIR', 'Sedekah Air Bersih & Sumur', 'sedekah', 'Penyediaan pasokan air bersih bagi wilayah terdampak kekeringan dan krisis sanitasi.'),
  ('SDK-JARIYAH', 'Sedekah Jariyah', 'sedekah', 'Sedekah berkelanjutan untuk fasilitas publik, mushaf Al-Qur''an, dan sarana ilmu bermanfaat.'),
  ('SDK-SUBUH', 'Sedekah Subuh', 'sedekah', 'Program sedekah rutin harian di waktu subuh untuk membantu kebutuhan mendesak fakir miskin.'),

  -- WAKAF (5 Program)
  ('WKF-PRODUKTIF', 'Wakaf Produktif UMKM', 'wakaf', 'Wakaf tunai yang dikelola secara produktif untuk permodalan dan pemberdayaan UMKM umat.'),
  ('WKF-MASJID', 'Wakaf Tanah & Pembangunan Masjid', 'wakaf', 'Pembebasan lahan dan pembangunan fisik masjid sebagai aset wakaf abadi umat.'),
  ('WKF-SUMUR', 'Wakaf Sumur & Sarana Air Bersih', 'wakaf', 'Pembangunan sumur bor dan instalasi air bersih permanen untuk masyarakat desa terpencil.'),
  ('WKF-PESANTREN', 'Wakaf Pendidikan & Pesantren', 'wakaf', 'Pembangunan asrama santri, ruang kelas madrasah, dan perpustakaan pesantren.'),
  ('WKF-ALKES', 'Wakaf Alat Kesehatan', 'wakaf', 'Pengadaan alat medis rumah sakit/klinik umat yang manfaatnya terus mengalir bagi pasien dhuafa.')
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  ziswaf_type = EXCLUDED.ziswaf_type,
  description = EXCLUDED.description;
