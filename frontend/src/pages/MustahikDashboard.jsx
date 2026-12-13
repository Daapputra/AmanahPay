import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HandHeart, FileCheck2, ShieldCheck, ArrowRight, Wallet } from 'lucide-react';
import Layout from '../components/Layout';
import StatCard from '../components/StatCard';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatIDR, formatDateTime, STATUS_STYLES, statusLabel, requestTypeLabel } from '../utils/format';

export default function MustahikDashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/stats')
      .then(setStats)
      .catch((err) => setError(err.message));
  }, []);

  const personal = stats?.personal;

  return (
    <Layout
      title="Dasbor Mustahik"
      subtitle="Pantau pengajuan bantuan dan penyaluran hak Anda dengan perlindungan martabat (Hifz al-Irdh)"
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D4A017]/40 bg-[#D4A017]/10 p-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-[#8A6508]" />
          <p className="text-xs sm:text-sm text-slate-800">
            Informasi ekonomi dan dokumen pendukung Anda dienkripsi AES-256-GCM dan tidak pernah
            ditampilkan ke publik.
          </p>
        </div>
        <Link to="/assistance" className="btn-emerald py-2 text-xs">
          Ajukan Bantuan <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Bantuan Diterima"
          value={Number(personal?.totalReceivedAmount || 0)}
          subtitle="Penyaluran selesai"
          icon={Wallet}
        />
        <StatCard
          title="Jumlah Pengajuan"
          value={Number(personal?.totalApplications || 0)}
          format="number"
          subtitle="Riwayat pengajuan"
          icon={HandHeart}
        />
        <StatCard
          title="Penyaluran Diterima"
          value={Number(personal?.totalDistributionsCount || 0)}
          format="number"
          subtitle="Kali penyaluran"
          icon={FileCheck2}
          accent="gold"
        />
        <StatCard
          title="Status Verifikasi"
          value={statusLabel(profile?.verificationStatus || 'pending')}
          subtitle={`Asnaf: ${profile?.asnafCategory || '-'}`}
          icon={ShieldCheck}
          accent="slate"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-amanah p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Status Pengajuan Bantuan</h2>
            <Link to="/assistance" className="text-xs font-bold text-[#044E32] hover:underline">
              Kelola Pengajuan
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {(personal?.recentApplications || []).length === 0 && (
              <p className="text-sm text-slate-500">Belum ada pengajuan bantuan.</p>
            )}
            {(personal?.recentApplications || []).map((app) => (
              <div key={app.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">{app.application_code}</span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      STATUS_STYLES[app.status] || ''
                    }`}
                  >
                    {statusLabel(app.status)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{app.purpose_summary}</p>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>{formatIDR(app.requested_amount)}</span>
                  <span>{formatDateTime(app.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-amanah p-6">
          <h2 className="text-base font-bold text-slate-900">Riwayat Bantuan Diterima</h2>
          <div className="mt-4 space-y-3">
            {(personal?.recentDistributions || []).length === 0 && (
              <p className="text-sm text-slate-500">Belum ada riwayat penyaluran yang diterima.</p>
            )}
            {(personal?.recentDistributions || []).map((d) => (
              <div key={d.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#044E32]">{formatIDR(d.amount)}</span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      STATUS_STYLES[d.disbursement_status] || ''
                    }`}
                  >
                    {statusLabel(d.disbursement_status)}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-slate-800">
                  {d.distribution_code} · {d.category_name}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  {d.disbursement_method} · {formatDateTime(d.disbursed_at)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  );
}
