import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  EyeOff,
  FileCheck2,
  HeartHandshake,
  BookOpen,
  ArrowRight,
  Sparkles,
  Scale,
  UserCheck,
} from 'lucide-react';
import { api } from '../services/api';
import ZiswafChart from '../components/ZiswafChart';
import Logo from '../components/Logo';
import AnimatedNumber from '../components/AnimatedNumber';

export default function LandingPage() {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    api
      .get('/dashboard/public-summary')
      .then((res) => setSummary(res.summary))
      .catch(() => {});
  }, []);

  const islamicPrinciples = [
    {
      title: 'QS. An-Nisa Ayat 58 (Prinsip Amanah)',
      desc: 'Allah memerintahkan agar menyampaikan amanah kepada yang berhak dan menetapkan hukum secara adil. AmanahZIS memperlakukan dana umat dan data pribadi sebagai amanah yang wajib dijaga integritasnya.',
      icon: Scale,
    },
    {
      title: 'Hifz al-Nafs (Perlindungan Jiwa & Keselamatan)',
      desc: 'Melindungi mustahik dari risiko eksploitasi, penipuan, atau stigma sosial dengan mengamankan alamat, identitas, dan dokumen pendukung di balik kontrol akses ketat.',
      icon: HeartHandshake,
    },
    {
      title: 'Hifz al-Irdh (Perlindungan Kehormatan)',
      desc: 'Menjaga martabat penerima bantuan. Kondisi kemiskinan, penghasilan, dan tanggungan mustahik tidak pernah dipajang di ruang publik atau laporan terbuka.',
      icon: ShieldCheck,
    },
    {
      title: 'Prinsip Digital Amanah',
      desc: 'Data pribadi bukan komoditas. Seluruh data sensitif dienkripsi AES-256-GCM saat disimpan dan pengguna memiliki kendali penuh atas ekspor maupun penghapusan datanya.',
      icon: Lock,
    },
    {
      title: 'Larangan Tajassus (QS. Al-Hujurat: 12)',
      desc: 'Melarang pengintaian atau pengaksesan informasi pribadi tanpa hak. Backend menegakkan RBAC berlapis serta mencatat setiap akses data sensitif dalam Audit Log permanen.',
      icon: EyeOff,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F3F7F5] text-slate-800">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-8">
          <Logo size="md" subtitle="Platform ZISWAF Berbasis Privasi" />

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#layanan" className="hover:text-[#044E32]">
              Layanan ZISWAF
            </a>
            <a href="#privasi" className="hover:text-[#044E32]">
              Keunggulan Privasi
            </a>
            <a href="#prinsip-islam" className="hover:text-[#044E32]">
              Digital Amanah
            </a>
            <a href="#transparansi" className="hover:text-[#044E32]">
              Transparansi Agregat
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/login" className="btn-outline py-2 px-3.5 text-xs sm:text-sm">
              Masuk
            </Link>
            <Link to="/register" className="btn-emerald py-2 px-3.5 text-xs sm:text-sm">
              Daftar
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#033B26] via-[#044E32] to-[#088F5A] text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4A017]/50 bg-[#D4A017]/15 px-3.5 py-1.5 text-xs font-semibold text-[#FDE68A]">
                <Sparkles className="h-3.5 w-3.5" />
                Berbasis Prinsip Digital Amanah dalam Islam
              </div>
              <h1 className="mt-5 text-3xl font-extrabold leading-tight sm:text-5xl">
                Kelola Zakat, Infak, Sedekah & Wakaf dengan{' '}
                <span className="text-[#FDE68A]">Privasi Terjaga</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-emerald-50/90 sm:text-lg">
                AmanahZIS menggabungkan transparansi agregat pengelolaan dana umat dengan perlindungan
                martabat mustahik serta anonimitas muzakki. Data sensitif dienkripsi AES-256-GCM dan
                setiap akses diaudit secara permanen.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#D4A017] px-6 py-3 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-[#EAB308]"
                >
                  Mulai Tunaikan / Ajukan Bantuan
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                >
                  Masuk ke Dasbor
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-md shadow-xl">
                <div className="flex items-center justify-between border-b border-white/15 pb-4">
                  <span className="text-sm font-bold text-[#FDE68A]">Jaminan Perlindungan Data</span>
                  <Lock className="h-4 w-4 text-[#FDE68A]" />
                </div>
                <ul className="mt-4 space-y-3.5 text-sm text-emerald-50">
                  <li className="flex items-start gap-3">
                    <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE68A]" />
                    <span>Identitas muzakki disamarkan dari pengguna lain & tampilan publik.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE68A]" />
                    <span>Kondisi ekonomi mustahik dienkripsi AES-256-GCM, bukan plaintext.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE68A]" />
                    <span>RBAC berlapis: hanya admin berwenang yang dapat memverifikasi data sensitif.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE68A]" />
                    <span>Log audit permanen & Dasbor Privasi untuk ekspor atau hapus data pribadi.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Public Aggregate Transparency Section */}
      <section id="transparansi" className="mx-auto max-w-7xl px-4 py-14 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#044E32]">
              Transparansi Agregat Tanpa Ekspos Privasi
            </span>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">Ringkasan Dana Umat AmanahZIS</h2>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#044E32]">
            0 Data Pribadi Ditampilkan ke Publik
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-amanah card-hover p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Zakat Terkumpul</p>
            <p className="mt-2 whitespace-nowrap text-xl font-bold tabular-nums text-[#044E32] xl:text-2xl">
              <AnimatedNumber value={Number(summary?.totalZakat || 0)} />
            </p>
          </div>
          <div className="card-amanah card-hover p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Infak & Sedekah</p>
            <p className="mt-2 whitespace-nowrap text-xl font-bold tabular-nums text-slate-900 xl:text-2xl">
              <AnimatedNumber value={Number(summary?.totalInfakSedekah || 0)} />
            </p>
          </div>
          <div className="card-amanah card-hover p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Wakaf Produktif</p>
            <p className="mt-2 whitespace-nowrap text-xl font-bold tabular-nums text-[#8A6508] xl:text-2xl">
              <AnimatedNumber value={Number(summary?.totalWakaf || 0)} />
            </p>
          </div>
          <div className="card-amanah card-hover p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Bantuan Tersalurkan</p>
            <p className="mt-2 whitespace-nowrap text-xl font-bold tabular-nums text-slate-900 xl:text-2xl">
              <AnimatedNumber value={Number(summary?.totalDistributedAmount || 0)} />
            </p>
            <p className="mt-1 text-xs text-slate-500">
              <AnimatedNumber value={Number(summary?.totalDistributionsCount || 0)} format="number" /> penyaluran terverifikasi
            </p>
          </div>
        </div>

        {summary?.chartSeries && (
          <div className="mt-6">
            <ZiswafChart series={summary.chartSeries} />
          </div>
        )}
      </section>

      {/* Services Section */}
      <section id="layanan" className="bg-white border-y border-slate-200/80 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-[#044E32]">Layanan ZISWAF</span>
            <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              Ekosistem Pengelolaan Zakat, Infak, Sedekah & Wakaf
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                name: 'Zakat Maal & Profesi',
                desc: 'Penunaian zakat harta, penghasilan, dan fitrah dengan bukti pembayaran resmi yang terlindungi.',
              },
              {
                name: 'Infak Terikat',
                desc: 'Dukungan pendidikan dan pemberdayaan umat dengan pelacakan status transaksi yang jelas.',
              },
              {
                name: 'Sedekah Kemanusiaan',
                desc: 'Penyaluran pangan pokok dan layanan kesehatan darurat bagi keluarga prasejahtera.',
              },
              {
                name: 'Wakaf Produktif',
                desc: 'Pengelolaan wakaf tunai untuk pemberdayaan ekonomi mikro secara amanah dan akuntabel.',
              },
            ].map((item) => (
              <div key={item.name} className="card-amanah card-hover p-6 hover:border-[#088F5A]/40">
                <div className="h-2 w-10 rounded-full bg-gradient-to-r from-[#044E32] to-[#088F5A]" />
                <h3 className="mt-4 text-base font-bold text-slate-900">{item.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy Features */}
      <section id="privasi" className="mx-auto max-w-7xl px-4 py-14 sm:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#044E32]">
            Arsitektur Privacy-by-Design
          </span>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Keunggulan Perlindungan Privasi AmanahZIS
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="card-amanah card-hover p-6">
            <Lock className="h-7 w-7 text-[#044E32]" />
            <h3 className="mt-4 text-base font-bold text-slate-900">Enkripsi AES-256-GCM</h3>
            <p className="mt-2 text-sm text-slate-600">
              NIK, nomor telepon, alamat, dan kondisi ekonomi mustahik dienkripsi sebelum disimpan ke
              database PostgreSQL.
            </p>
          </div>
          <div className="card-amanah card-hover p-6">
            <EyeOff className="h-7 w-7 text-[#8A6508]" />
            <h3 className="mt-4 text-base font-bold text-slate-900">Penyamaran & Anonimisasi</h3>
            <p className="mt-2 text-sm text-slate-600">
              Muzakki maupun mustahik direpresentasikan dengan alias anonim. Bahkan staf operasional
              tanpa otorisasi khusus hanya melihat data tersamar.
            </p>
          </div>
          <div className="card-amanah card-hover p-6">
            <FileCheck2 className="h-7 w-7 text-[#044E32]" />
            <h3 className="mt-4 text-base font-bold text-slate-900">Kendali Penuh & Log Audit</h3>
            <p className="mt-2 text-sm text-slate-600">
              Setiap pengguna dapat mengekspor data pribadinya, mengajukan penghapusan/anonimisasi,
              serta memantau riwayat akses akun melalui Dasbor Privasi.
            </p>
          </div>
        </div>
      </section>

      {/* Islamic Principles Section */}
      <section id="prinsip-islam" className="bg-[#033B26] text-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FDE68A]">
                <BookOpen className="h-4 w-4" />
                Landasan Syariah & Etika Digital
              </div>
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                Integrasi Prinsip Islam dalam Desain Sistem
              </h2>
            </div>
            <p className="max-w-md text-sm text-emerald-100/90">
              Setiap kontrol keamanan teknis pada AmanahZIS diturunkan langsung dari maqashid syariah
              dan etika amanah dalam bermuamalah digital.
            </p>
          </div>

          {/* Layout 5 kartu seimbang: 3 di baris atas, 2 simetris di tengah baris bawah */}
          <div className="mt-10 flex flex-wrap justify-center gap-6">
            {islamicPrinciples.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.title}
                  className="w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)] rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/15 hover:shadow-lg"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4A017]/20 text-[#FDE68A]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-white">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-emerald-100/90">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-8 text-xs text-slate-500">
          <p>© 2026 AmanahZIS – Platform ZISWAF Berbasis Prinsip Digital Amanah.</p>
          <p>Data demonstrasi menggunakan entitas fiktif (bukan data pribadi asli).</p>
        </div>
      </footer>
    </div>
  );
}
