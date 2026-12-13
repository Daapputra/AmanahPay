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
import Logo from '../components/Logo';
import AnimatedNumber from '../components/AnimatedNumber';
import ScrollReveal, { useInView } from '../components/ScrollReveal';

export default function LandingPage() {
  const [summary, setSummary] = useState(null);
  const [statsRef, statsInView] = useInView({ threshold: 0.15 });
  const [servicesRef, servicesInView] = useInView({ threshold: 0.15 });
  const [privacyRef, privacyInView] = useInView({ threshold: 0.15 });
  const [principlesRef, principlesInView] = useInView({ threshold: 0.12 });

  useEffect(() => {
    api
      .get('/dashboard/public-summary')
      .then((res) => setSummary(res.summary))
      .catch(() => { });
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
      <section className="relative overflow-hidden border-b border-emerald-900/15 bg-gradient-to-br from-[#033A25] via-[#044E32] to-[#076B46] text-white">
        {/* Pola Ornamen Geometris Islami SVG tipis & merata */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="islamic-geo" width="64" height="64" patternUnits="userSpaceOnUse">
              <path
                d="M32 4 L40 24 L60 32 L40 40 L32 60 L24 40 L4 32 L24 24 Z"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1"
              />
              <rect
                x="20"
                y="20"
                width="24"
                height="24"
                fill="none"
                stroke="#FDE68A"
                strokeWidth="0.8"
                transform="rotate(45 32 32)"
              />
              <circle cx="32" cy="32" r="4" fill="none" stroke="#FFFFFF" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#islamic-geo)" />
        </svg>

        {/* Siluet kubah & menara masjid tipis khusus di sepanjang tepi bawah (footer hero) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-24 w-full opacity-15"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fill="#FFFFFF"
            d="M0,120 L0,98 L90,98 L90,74 C90,56 120,44 135,34 C150,44 180,56 180,74 L180,98 L250,98 L250,46 L256,30 L262,46 L262,98 L360,98 L360,82 C360,68 386,58 400,50 C414,58 440,68 440,82 L440,98 L560,98 L560,38 L566,20 L572,38 L572,98 L615,98 L615,72 C615,42 680,22 720,6 C760,22 825,42 825,72 L825,98 L868,98 L868,38 L874,20 L880,38 L880,98 L1000,98 L1000,82 C1000,68 1026,58 1040,50 C1054,58 1080,68 1080,82 L1080,98 L1178,98 L1178,46 L1184,30 L1190,46 L1190,98 L1260,98 L1260,74 C1260,56 1290,44 1305,34 C1320,44 1350,56 1350,74 L1350,98 L1440,98 L1440,120 Z"
          />
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-28 pt-16 sm:px-8 sm:pb-32 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4A017]/50 bg-[#033A25]/60 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#FDE68A] backdrop-blur-sm">
                Amanah Digital • Transparan & Terjaga
              </div>
              <h1 className="mt-5 max-w-2xl font-['Plus_Jakarta_Sans'] text-3xl font-extrabold leading-[1.15] tracking-tight sm:text-5xl">
                Salurkan Zakat, Infak, Sedekah & Wakaf dengan{' '}
                <span className="font-['Lora'] italic font-bold text-[#FDE68A]">Privasi Terjaga</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-emerald-50/90 sm:text-lg">
                Wujudkan kepedulian sosial secara transparan tanpa mengorbankan privasi. AmanahZIS
                melindungi kerahasiaan identitas donatur serta menjaga martabat setiap penerima
                manfaat melalui sistem keamanan terenkripsi.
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
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  Masuk ke Dasbor
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-emerald-400/20 bg-[#033A25]/80 p-6 backdrop-blur-md shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/15 pb-4">
                  <span className="text-sm font-bold text-[#FDE68A]">Jaminan Perlindungan Data</span>
                  <Lock className="h-4 w-4 text-[#FDE68A]" />
                </div>
                <ul className="mt-4 space-y-3.5 text-sm leading-relaxed text-emerald-50">
                  <li className="flex items-start gap-3">
                    <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE68A]" />
                    <span>Identitas muzakki disamarkan dan tidak pernah dipublikasikan ke halaman umum.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE68A]" />
                    <span>Data ekonomi mustahik terenkripsi penuh demi menjaga kehormatan penerima.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE68A]" />
                    <span>Akses data sensitif dibatasi ketat hanya untuk petugas amil yang berwenang.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FDE68A]" />
                    <span>Setiap akses data tercatat transparan dengan kendali penuh di Dasbor Privasi.</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Public Aggregate Transparency Section */}
      <section ref={statsRef} id="transparansi" className="mx-auto max-w-7xl overflow-x-hidden px-4 py-14 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#044E32]">
              Transparansi Amanah & Terbuka
            </span>
            <h2 className="mt-1 font-['Plus_Jakarta_Sans'] text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Ringkasan Dana Umat AmanahZIS
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Pantau penghimpunan dan penyaluran dana umat secara terbuka dalam angka agregat, tanpa
              pernah menampilkan identitas donatur maupun kondisi penerima manfaat.
            </p>
          </div>
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-[#044E32]">
            Tanpa Ekspos Data Pribadi
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: 'Saldo Dana Zakat',
              value: Number(summary?.totalZakat || 0),
              color: 'text-[#044E32]',
              subText: `Total masuk: ${formatIDR(summary?.grossZakat || 0)}`,
            },
            {
              title: 'Saldo Infak & Sedekah',
              value: Number(summary?.totalInfakSedekah || 0),
              color: 'text-slate-900',
              subText: `Total masuk: ${formatIDR(summary?.grossInfakSedekah || 0)}`,
            },
            {
              title: 'Saldo Wakaf Produktif',
              value: Number(summary?.totalWakaf || 0),
              color: 'text-[#8A6508]',
              subText: `Total masuk: ${formatIDR(summary?.grossWakaf || 0)}`,
            },
            {
              title: 'Bantuan Tersalurkan',
              value: Number(summary?.totalDistributedAmount || 0),
              color: 'text-slate-900',
              subCount: Number(summary?.totalDistributionsCount || 0),
            },
          ].map((kpi, idx) => (
            <ScrollReveal key={kpi.title} visible={statsInView} direction="up" delayMs={(idx + 1) * 100}>
              <div className="card-amanah card-hover h-full p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {kpi.title}
                </p>
                <p className={`mt-2 whitespace-nowrap text-xl font-bold tabular-nums xl:text-2xl ${kpi.color}`}>
                  <AnimatedNumber value={kpi.value} duration={1800} active={statsInView} />
                </p>
                {kpi.subText && <p className="mt-1 text-xs text-slate-500">{kpi.subText}</p>}
                {typeof kpi.subCount === 'number' && (
                  <p className="mt-1 text-xs text-slate-500">
                    <AnimatedNumber value={kpi.subCount} format="number" duration={1800} active={statsInView} /> penyaluran terverifikasi
                  </p>
                )}
              </div>
            </ScrollReveal>
          ))}
        </div>

        {summary?.chartSeries && (
          <div className="mt-6">
            <ZiswafChart series={summary.chartSeries} triggerOnScroll />
          </div>
        )}
      </section>

      {/* Services Section — 4 kartu geser dari Kanan ke Kiri (translate-x-16 -> 0, delay 100-400ms) */}
      <section ref={servicesRef} id="layanan" className="overflow-x-hidden bg-white border-y border-slate-200/80 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#044E32]">Layanan ZISWAF</span>
            <h2 className="mt-1 font-['Plus_Jakarta_Sans'] text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Ekosistem Pengelolaan Zakat, Infak, Sedekah & Wakaf
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              Salurkan setiap kebaikan melalui program terukur yang memudahkan niat ibadah Anda dan
              menjangkau saudara yang paling membutuhkan.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                name: 'Zakat Maal & Profesi',
                desc: 'Tunaikan zakat harta, penghasilan, dan fitrah dengan perhitungan nisab praktis serta bukti pembayaran resmi yang terjaga.',
              },
              {
                name: 'Infak Pendidikan & Sosial',
                desc: 'Dukung beasiswa anak yatim, fasilitas ibadah, dan program pemberdayaan umat dengan status penyaluran yang jelas.',
              },
              {
                name: 'Sedekah Kemanusiaan',
                desc: 'Hadirkan paket pangan pokok, air bersih, dan bantuan kesehatan darurat bagi keluarga prasejahtera secara bermartabat.',
              },
              {
                name: 'Wakaf Produktif',
                desc: 'Kembangkan wakaf tunai menjadi modal usaha mikro dan sarana umat yang manfaatnya terus mengalir secara berkelanjutan.',
              },
            ].map((item, idx) => (
              <ScrollReveal
                key={item.name}
                visible={servicesInView}
                direction="right-to-left"
                delayMs={(idx + 1) * 100}
              >
                <div className="card-amanah card-hover h-full p-6 hover:border-[#088F5A]/40">
                  <div className="h-2 w-10 rounded-full bg-gradient-to-r from-[#044E32] to-[#088F5A]" />
                  <h3 className="mt-4 text-base font-bold text-slate-900">{item.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy Features — 3 kartu geser dari Kiri ke Kanan (-translate-x-16 -> 0, delay 100/250/400ms) */}
      <section ref={privacyRef} id="privasi" className="mx-auto max-w-7xl overflow-x-hidden px-4 py-14 sm:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-[#044E32]">
            Perlindungan Data Sejak Awal
          </span>
          <h2 className="mt-1 font-['Plus_Jakarta_Sans'] text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Keunggulan Perlindungan Privasi AmanahZIS
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            Kami merancang setiap langkah transaksi agar kerahasiaan donatur dan kehormatan penerima
            manfaat selalu terlindungi dari awal hingga akhir.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: Lock,
              iconColor: 'text-[#044E32]',
              title: 'Data Sensitif Terenkripsi Penuh',
              desc: 'Identitas pribadi, kontak, alamat, dan kondisi ekonomi mustahik diamankan dengan enkripsi tingkat tinggi sebelum tersimpan di sistem.',
            },
            {
              icon: EyeOff,
              iconColor: 'text-[#8A6508]',
              title: 'Identitas Tersamar & Bermartabat',
              desc: 'Nama donatur maupun penerima manfaat diwakili alias anonim sehingga tidak terbuka kepada publik atau pihak yang tidak berwenang.',
            },
            {
              icon: FileCheck2,
              iconColor: 'text-[#044E32]',
              title: 'Kendali Penuh di Tangan Pemilik Data',
              desc: 'Anda dapat melihat data pribadi, mengunduh salinannya, meminta penghapusan, serta memantau riwayat akses kapan saja melalui Dasbor Privasi.',
            },
          ].map((feat, idx) => {
            const Icon = feat.icon;
            const privacyDelays = [100, 250, 400];
            return (
              <ScrollReveal
                key={feat.title}
                visible={privacyInView}
                direction="left-to-right"
                delayMs={privacyDelays[idx] ?? 100}
              >
                <div className="card-amanah card-hover h-full p-6">
                  <Icon className={`h-7 w-7 ${feat.iconColor}`} />
                  <h3 className="mt-4 font-['Plus_Jakarta_Sans'] text-base font-bold tracking-tight text-slate-900">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* Islamic Principles Section — 5 kartu naik dari Bawah ke Atas (translate-y-12 -> 0, delay 100-500ms) */}
      <section
        ref={principlesRef}
        id="prinsip-islam"
        className="relative overflow-x-hidden overflow-y-hidden border-t-4 border-[#D4A017]/60 bg-gradient-to-b from-[#044E32] via-[#033B26] to-[#022C1C] py-16 sm:py-20 text-white"
      >
        <div className="relative mx-auto max-w-7xl px-4 sm:px-8">
          <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FDE68A]">
                <BookOpen className="h-4 w-4" />
                Landasan Syariah & Etika Digital
              </div>
              <h2 className="mt-2 font-['Plus_Jakarta_Sans'] text-2xl font-bold tracking-tight sm:text-3xl">
                Integrasi Prinsip Islam dalam Desain Sistem
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-emerald-100/90">
              Setiap perlindungan keamanan di AmanahZIS lahir dari nilai maqashid syariah dan etika
              amanah dalam melayani sesama di era digital.
            </p>
          </div>

          {/* Sub-header Kaligrafi QS. An-Nisa: 58 ringkas & menyatu tanpa kotak banner */}
          <ScrollReveal visible={principlesInView} delayMs={50}>
            <div className="my-6 border-y border-emerald-400/15 py-5 text-center">
              <p
                dir="rtl"
                lang="ar"
                style={{ fontFamily: "'Amiri', 'Traditional Arabic', serif" }}
                className="text-2xl leading-relaxed text-[#FDE68A] md:text-3xl"
              >
                إِنَّ اللَّهَ يَأْمُرُكُمْ أَنْ تُؤَدُّوا الْأَمَانَاتِ إِلَىٰ أَهْلِهَا
              </p>
              <p className="mx-auto mt-2 max-w-2xl text-xs italic text-emerald-100/90 sm:text-sm">
                &ldquo;Sesungguhnya Allah menyuruh kamu menyampaikan amanat kepada yang berhak menerimanya...&rdquo;{' '}
                <span className="not-italic font-semibold text-[#FDE68A]">(QS. An-Nisa: 58)</span>
              </p>
            </div>
          </ScrollReveal>

          {/* 5 Kartu Prinsip Islam: 3 di baris atas + 2 simetris di tengah baris bawah */}
          <div className="mt-8 flex flex-wrap justify-center gap-6">
            {islamicPrinciples.map((p, idx) => {
              const Icon = p.icon;
              return (
                <ScrollReveal
                  key={p.title}
                  visible={principlesInView}
                  direction="up"
                  delayMs={(idx + 1) * 100}
                  className="w-full md:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]"
                >
                  <div className="group relative h-full overflow-hidden rounded-2xl border border-emerald-400/20 border-t-2 border-t-[#D4A017]/60 bg-gradient-to-br from-[#076B46]/90 via-[#055839]/90 to-[#033F28]/95 p-5 sm:p-6 backdrop-blur-md transition-all duration-300 hover:-translate-y-1.5 hover:border-[#D4A017]/70 hover:shadow-[0_12px_30px_-10px_rgba(212,160,23,0.25)]">
                    {/* Pendaran halus aksen emas di sudut kanan atas saat hover */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#D4A017]/10 blur-2xl transition-opacity duration-300 group-hover:opacity-100 opacity-50"
                    />
                    <div className="relative z-10">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4A017]/40 bg-gradient-to-br from-[#D4A017]/25 to-emerald-500/10 text-[#FDE68A] shadow-sm transition-transform duration-300 group-hover:scale-105">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 text-[15px] lg:text-[13.5px] xl:text-[14.5px] font-bold tracking-tight text-white xl:whitespace-nowrap">
                        {p.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-emerald-50/90">{p.desc}</p>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-emerald-900/10 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-8 text-xs text-slate-500">
          <p>© 2026 AmanahZIS – Platform ZISWAF Berbasis Prinsip Digital Amanah.</p>
          <p>Data demonstrasi menggunakan entitas fiktif (bukan data pribadi asli).</p>
        </div>
      </footer>
    </div>
  );
}
