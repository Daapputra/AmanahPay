import React, { useEffect, useState } from 'react';
import { Lock, Download, Trash2, Eye, History, ShieldCheck } from 'lucide-react';
import Layout from '../components/Layout';
import PrivacyBadge from '../components/PrivacyBadge';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatDateTime,
  formatIDR,
  STATUS_STYLES,
  statusLabel,
  requestTypeLabel,
  ROLE_LABELS,
  auditActionLabel,
} from '../utils/format';

export default function PrivacyDashboard() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [deletionReason, setDeletionReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  async function loadOverview() {
    try {
      const data = await api.get('/privacy/overview');
      setOverview(data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  async function handleExportData() {
    setError('');
    setFeedback('');
    try {
      const exported = await api.get('/privacy/export');
      const blob = new Blob([JSON.stringify(exported, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `amanahpay-personal-data-${user?.displayAlias || 'user'}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setFeedback('Ekspor data pribadi (JSON) berhasil diunduh dan tercatat pada riwayat.');
      await loadOverview();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRequestDeletion(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const res = await api.post('/privacy/deletion-request', { reason: deletionReason });
      setFeedback(res.message);
      setDeletionReason('');
      await loadOverview();
    } catch (err) {
      setError(err.message);
    }
  }

  const stored = overview?.storedData;

  return (
    <Layout
      title="Dasbor Privasi"
      subtitle="Kendali penuh atas data pribadi Anda sesuai prinsip Digital Amanah"
    >
      {error && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {feedback && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      {/* Top Actions */}
      <div className="card-amanah p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900">Hak Portabilitas & Penghapusan Data</h2>
            <PrivacyBadge label="Kendali Pemilik Data" />
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Anda berhak mengetahui data apa yang disimpan, bagaimana penggunaannya, mengekspor salinan data,
            atau meminta penghapusan/anonimisasi PII.
          </p>
        </div>

        <button type="button" onClick={handleExportData} className="btn-emerald">
          <Download className="h-4 w-4" /> Ekspor Data Pribadi (JSON)
        </button>
      </div>

      {/* Stored Data & Data Usage Purposes */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-amanah p-6">
          <div className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-[#044E32]" />
            <h3 className="text-base font-bold text-slate-900">Data Pribadi yang Tersimpan</h3>
          </div>

          {stored && (
            <div className="mt-4 space-y-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-4 space-y-1.5">
                <p className="text-xs font-bold uppercase text-slate-500">Akun & Identitas Anonim</p>
                <p>Email: <span className="font-semibold">{stored.account?.email}</span></p>
                <p>Alias Sistem: <span className="font-semibold">{stored.account?.display_alias}</span></p>
                <p>Peran: <span className="font-semibold uppercase">{ROLE_LABELS[stored.role] || stored.role}</span></p>
              </div>

              {stored.profile && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-1.5">
                  <p className="text-xs font-bold uppercase text-[#044E32]">
                    Profil Terdekripsi (Khusus Anda)
                  </p>
                  <p>Nama Lengkap: <span className="font-semibold">{stored.profile.fullName}</span></p>
                  <p>NIK: <span className="font-semibold">{stored.profile.nik || '-'}</span></p>
                  <p>Telepon: <span className="font-semibold">{stored.profile.phone || '-'}</span></p>
                  <p>Alamat: <span className="font-semibold">{stored.profile.address || '-'}</span></p>
                  {stored.profile.economicCondition && (
                    <p className="text-xs text-slate-700 pt-1">
                      Kondisi Ekonomi: Penghasilan {formatIDR(stored.profile.economicCondition.monthlyIncome)},
                      Tanggungan {stored.profile.economicCondition.dependents} jiwa
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="card-amanah p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#044E32]" />
            <h3 className="text-base font-bold text-slate-900">Transparansi Penggunaan Data</h3>
          </div>

          <div className="mt-4 space-y-3">
            {(overview?.dataUsagePurposes || []).map((item) => (
              <div key={item.category} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-900">{item.category}</p>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#044E32]">
                    {item.encryption}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600">{item.purpose}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Deletion Request & Status */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {user?.role !== 'admin' && (
          <div className="card-amanah p-6">
            <div className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-rose-600" />
              <h3 className="text-base font-bold text-slate-900">Ajukan Penghapusan / Anonimisasi Data</h3>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Sesuai ketentuan akuntabilitas ZISWAF, setelah disetujui, seluruh PII Anda (nama, NIK, alamat, email)
              akan dihapus/dianonimkan sambil mempertahankan agregat akuntansi ZISWAF.
            </p>
            <form onSubmit={handleRequestDeletion} className="mt-4 space-y-3">
              <textarea
                rows={3}
                required
                value={deletionReason}
                onChange={(e) => setDeletionReason(e.target.value)}
                placeholder="Tuliskan alasan permohonan penghapusan data pribadi Anda..."
                className="input-amanah"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <Lock className="h-3.5 w-3.5" /> Kirim Permohonan Penghapusan
              </button>
            </form>
          </div>
        )}

        <div className={`card-amanah p-6 ${user?.role === 'admin' ? 'lg:col-span-2' : ''}`}>
          <h3 className="text-base font-bold text-slate-900">Riwayat Permohonan Privasi Anda</h3>
          <div className="mt-4 space-y-2.5">
            {(overview?.privacyRequests || []).length === 0 && (
              <p className="text-sm text-slate-500">Belum ada permohonan ekspor atau penghapusan data.</p>
            )}
            {(overview?.privacyRequests || []).map((pr) => (
              <div key={pr.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
                <div>
                  <p className="text-xs font-bold uppercase text-slate-800">{requestTypeLabel(pr.request_type)}</p>
                  <p className="text-xs text-slate-500">{pr.reason}</p>
                  <p className="text-[11px] text-slate-400">{formatDateTime(pr.created_at)}</p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    STATUS_STYLES[pr.status] || ''
                  }`}
                >
                  {statusLabel(pr.status)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Personal Activity Log */}
      <div className="mt-6 card-amanah p-6">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-[#044E32]" />
          <h3 className="text-base font-bold text-slate-900">Riwayat Aktivitas & Akses Data Terkait Akun</h3>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4">Waktu</th>
                <th className="py-2 pr-4">Aksi</th>
                <th className="py-2 pr-4">Keterangan</th>
                <th className="py-2">Akses Sensitif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(overview?.accountActivity || []).map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 text-slate-500 whitespace-nowrap">{formatDateTime(log.created_at)}</td>
                  <td className="py-2.5 pr-4 font-bold text-slate-800">{auditActionLabel(log.action)}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{log.details}</td>
                  <td className="py-2.5">
                    {log.is_sensitive_access ? (
                      <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        Ya (Ter-audit)
                      </span>
                    ) : (
                      <span className="text-slate-400">Standar</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
