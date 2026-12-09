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
import { formatIDR } from '../utils/format';
import ZiswafChart from '../components/ZiswafChart';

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
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#047857] text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                Amanah<span className="text-[#047857]">ZIS</span>
              </span>
              <p className="text-[11px] font-medium text-[#9B7A14]">Privacy-First ZISWAF Platform</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#layanan" className="hover:text-[#047857]">
              Layanan ZISWAF
            </a>
            <a href="#privasi" className="hover:text-[#047857]">
              Keunggulan Privasi
            </a>
            <a href="#prinsip-islam" className="hover:text-[#047857]">
              Digital Amanah
            </a>
            <a href="#transparansi" className="hover:text-[#047857]">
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
      <section className="relative overflow-hidden bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#065f46] text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-8 sm:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-3.5 py-1.5 text-xs font-semibold text-[#F3E5AB]">
                <Sparkles className="h-3.5 w-3.5" />
                Berbasis Prinsip Digital Amanah dalam Islam
              </div>
              <h1 className="mt-5 text-3xl font-extrabold leading-tight sm:text-5xl">
                Kelola Zakat, Infak, Sedekah & Wakaf dengan{' '}
                <span className="text-[#F3E5AB]">Privasi Terjaga</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-emerald-50/90 sm:text-lg">
                AmanahZIS menggabungkan transparansi agregat pengelolaan dana umat dengan perlindungan
                martabat mustahik serta anonimitas muzakki. Data sensitif dienkripsi AES-256-GCM dan
                setiap akses diaudit secara permanen.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-6 py-3 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-[#c49f2c]"
                >
                  Mulai Tunaikan / Ajukan Bantuan
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                >
                  Masuk ke Dashboard
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-md shadow-xl">
                <div className="flex items-center justify-between border-b border-white/15 pb-4">
                  <span className="text-sm font-bold text-[#F3E5AB]">Jaminan Perlindungan Data</span>
                  <Lock className="h-4 w-4 text-[#F3E5AB]" />
                </div>
                <ul className="mt-4 space-y-3.5 text-sm text-emerald-50">
                  <li className="flex items-start gap-3">
                    <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-[#F3E5AB]" />
                    <span>Identitas muzakki disamarkan dari pengguna lain & tampilan publik.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#F3E5AB]" />
                    <span>Kondisi ekonomi mustahik dienkripsi AES-256-GCM, bukan plaintext.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#F3E5AB]" />
                    <span>RBAC berlapis: hanya admin berwenang yang dapat memverifikasi data sensitif.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-[#F3E5AB]" />
                    <span>Audit log immutable & Privacy Dashboard untuk ekspor atau hapus data pribadi.</span>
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
            <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
              Transparansi Agregat Tanpa Ekspos Privasi
            </span>
            <h2 className="mt-1 text-2xl font-bold text-slate-900">Ringkasan Dana Umat AmanahZIS</h2>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#047857]">
            0 Data Pribadi Ditampilkan ke Publik
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-amanah p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">Total Zakat Terkumpul</p>
            <p className="mt-2 text-2xl font-bold text-[#047857]">
              {formatIDR(summary?.totalZakat || 0)}
            </p>
          </div>
          <div className="card-amanah p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">Total Infak & Sedekah</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatIDR(summary?.totalInfakSedekah || 0)}
            </p>
          </div>
          <div className="card-amanah p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">Total Wakaf Produktif</p>
            <p className="mt-2 text-2xl font-bold text-[#9B7A14]">
              {formatIDR(summary?.totalWakaf || 0)}
            </p>
          </div>
          <div className="card-amanah p-5">
            <p className="text-xs font-semibold uppercase text-slate-500">Bantuan Tersalurkan</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatIDR(summary?.totalDistributedAmount || 0)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {summary?.totalDistributionsCount || 0} penyaluran terverifikasi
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
            <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">Layanan ZISWAF</span>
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
              <div key={item.name} className="card-amanah p-6 hover:border-[#047857]/40 transition">
                <div className="h-2 w-10 rounded-full bg-[#047857]" />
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
          <span className="text-xs font-bold uppercase tracking-wider text-[#047857]">
            Arsitektur Privacy-by-Design
          </span>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Keunggulan Perlindungan Privasi AmanahZIS
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="card-amanah p-6">
            <Lock className="h-7 w-7 text-[#047857]" />
            <h3 className="mt-4 text-base font-bold text-slate-900">Enkripsi AES-256-GCM</h3>
            <p className="mt-2 text-sm text-slate-600">
              NIK, nomor telepon, alamat, dan kondisi ekonomi mustahik dienkripsi sebelum disimpan ke
              database PostgreSQL.
            </p>
          </div>
          <div className="card-amanah p-6">
            <EyeOff className="h-7 w-7 text-[#9B7A14]" />
            <h3 className="mt-4 text-base font-bold text-slate-900">Masking & Anonimisasi</h3>
            <p className="mt-2 text-sm text-slate-600">
              Muzakki maupun mustahik direpresentasikan dengan alias anonim. Bahkan staf operasional
              tanpa otorisasi khusus hanya melihat data ter-masking.
            </p>
          </div>
          <div className="card-amanah p-6">
            <FileCheck2 className="h-7 w-7 text-[#047857]" />
            <h3 className="mt-4 text-base font-bold text-slate-900">Kendali Penuh & Audit Log</h3>
            <p className="mt-2 text-sm text-slate-600">
              Setiap pengguna dapat mengekspor data pribadinya, mengajukan penghapusan/anonimisasi,
              serta memantau riwayat akses akun melalui Privacy Dashboard.
            </p>
          </div>
        </div>
      </section>

      {/* Islamic Principles Section */}
      <section id="prinsip-islam" className="bg-[#064e3b] text-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F3E5AB]">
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

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {islamicPrinciples.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.title}
                  className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#F3E5AB]">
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
