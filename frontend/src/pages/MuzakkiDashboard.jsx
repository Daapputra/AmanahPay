import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Coins, HandHeart, Landmark, Receipt, ArrowRight, EyeOff } from 'lucide-react';
import Layout from '../components/Layout';
import StatCard from '../components/StatCard';
import ZiswafChart from '../components/ZiswafChart';
import { api } from '../services/api';
import { formatIDR, formatDateTime, STATUS_STYLES, statusLabel, requestTypeLabel } from '../utils/format';

export default function MuzakkiDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/stats')
      .then(setStats)
      .catch((err) => setError(err.message));
  }, []);

  const personal = stats?.personal;
  const summary = stats?.summary;

  return (
    <Layout
      title="Dasbor Muzakki"
      subtitle="Pantau kontribusi ZISWAF pribadi Anda dengan jaminan anonimitas identitas"
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
        <div className="flex items-center gap-3">
          <EyeOff className="h-5 w-5 text-[#044E32]" />
          <p className="text-xs sm:text-sm text-slate-700">
            Identitas Anda disembunyikan dari pengguna lain dan publik sesuai prinsip{' '}
            <span className="font-bold text-[#044E32]">Digital Amanah</span>.
          </p>
        </div>
        <Link to="/transactions" className="btn-emerald py-2 text-xs">
          Tunaikan ZISWAF <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Zakat Pribadi"
          value={Number(personal?.myTotalZakat || 0)}
          subtitle="Terverifikasi"
          icon={Coins}
        />
        <StatCard
          title="Infak & Sedekah"
          value={Number(personal?.myTotalInfakSedekah || 0)}
          subtitle="Terverifikasi"
          icon={HandHeart}
        />
        <StatCard
          title="Wakaf Pribadi"
          value={Number(personal?.myTotalWakaf || 0)}
          subtitle="Wakaf produktif"
          icon={Landmark}
          accent="gold"
        />
        <StatCard
          title="Total Transaksi Saya"
          value={Number(personal?.myTransactionsCount || 0)}
          format="number"
          subtitle="Riwayat donasi pribadi"
          icon={Receipt}
          accent="slate"
        />
      </div>

      {summary?.chartSeries && (
        <div className="mt-6">
          <ZiswafChart series={summary.chartSeries} />
        </div>
      )}

      <div className="mt-6 card-amanah card-hover p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Riwayat Donasi Terakhir</h2>
          <Link to="/transactions" className="text-xs font-bold text-[#044E32] hover:underline">
            Lihat Semua & Unduh Bukti
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-4">No. Bukti</th>
                <th className="py-2 pr-4">Kategori</th>
                <th className="py-2 pr-4">Nominal</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Tanggal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(personal?.recentTransactions || []).map((tx) => (
                <tr key={tx.id}>
                  <td className="py-3 pr-4 font-semibold text-slate-900">{tx.receipt_number}</td>
                  <td className="py-3 pr-4 text-slate-700">{tx.category_name}</td>
                  <td className="py-3 pr-4 font-bold text-[#044E32]">{formatIDR(tx.amount)}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        STATUS_STYLES[tx.payment_status] || ''
                      }`}
                    >
                      {statusLabel(tx.payment_status)}
                    </span>
                  </td>
                  <td className="py-3 text-xs text-slate-500">{formatDateTime(tx.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
