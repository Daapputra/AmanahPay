import React, { useEffect, useState } from 'react';
import {
  Coins,
  HandHeart,
  Landmark,
  ArrowLeftRight,
  Users,
  Eye,
  ShieldAlert,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import Layout from '../components/Layout';
import StatCard from '../components/StatCard';
import ZiswafChart from '../components/ZiswafChart';
import Modal from '../components/Modal';
import SuccessModal from '../components/SuccessModal';
import PrivacyBadge from '../components/PrivacyBadge';
import { api } from '../services/api';
import { formatIDR, formatDateTime, STATUS_STYLES, statusLabel, requestTypeLabel, ROLE_LABELS } from '../utils/format';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [directory, setDirectory] = useState({ muzakki: [], mustahik: [] });
  const [usersList, setUsersList] = useState([]);
  const [privacyReqs, setPrivacyReqs] = useState([]);
  const [sensitiveModal, setSensitiveModal] = useState({ open: false, data: null, type: '' });
  const [successModal, setSuccessModal] = useState({ open: false, title: '', message: '', details: [], reference: null });
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  async function loadAll() {
    try {
      const [s, d, u, p] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/profiles/directory'),
        api.get('/admin/users'),
        api.get('/privacy/requests'),
      ]);
      setStats(s);
      setDirectory(d);
      setUsersList(u.users);
      setPrivacyReqs(p.requests);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleInspectSensitive(type, userId) {
    setError('');
    try {
      const res = await api.get(`/profiles/${type}/${userId}/sensitive`);
      setSensitiveModal({ open: true, data: res.profile, type });
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleVerifyMustahik(m, verificationStatus) {
    setError('');
    try {
      const res = await api.patch(`/profiles/mustahik/${m.userId}/verify`, { verificationStatus });
      setFeedback(res.message);
      setSuccessModal({
        open: true,
        title: 'Verifikasi Mustahik Berhasil',
        message: 'Status kelayakan penerima manfaat telah diperbarui dan dicatat di Log Audit.',
        reference: { label: 'Alias Mustahik', value: m.anonymousAlias },
        details: [
          { label: 'Nama Tersamar', value: m.maskedName },
          { label: 'Kategori Asnaf', value: String(m.asnafCategory || '-').toUpperCase() },
          { label: 'Status Baru', value: statusLabel(verificationStatus), highlight: true },
        ],
      });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggleUserAccess(u, field) {
    setError('');
    try {
      const payload =
        field === 'sensitive'
          ? { canViewSensitive: !u.canViewSensitive }
          : { isActive: !u.isActive };
      const res = await api.patch(`/admin/users/${u.id}/access`, payload);
      setFeedback(res.message);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleProcessPrivacy(reqId, decision) {
    setError('');
    try {
      const res = await api.patch(`/privacy/requests/${reqId}/process`, { decision });
      setFeedback(res.message);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  const summary = stats?.summary;
  const adm = stats?.adminMetrics;

  return (
    <Layout
      title="Dasbor Admin"
      subtitle="Pusat kendali ZISWAF, verifikasi mustahik, manajemen hak akses, dan tata kelola privasi"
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

      {/* KPI Cards: 3 kolom di layar laptop agar nominal tidak patah, 5 kolom penuh di layar lebar */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        <StatCard
          title="Saldo Dana Zakat"
          value={Number(summary?.totalZakat || 0)}
          subtitle={`Terkumpul: ${formatIDR(summary?.grossZakat || 0)}`}
          icon={Coins}
        />
        <StatCard
          title="Saldo Infak & Sedekah"
          value={Number(summary?.totalInfakSedekah || 0)}
          subtitle={`Terkumpul: ${formatIDR(summary?.grossInfakSedekah || 0)}`}
          icon={HandHeart}
        />
        <StatCard
          title="Saldo Wakaf"
          value={Number(summary?.totalWakaf || 0)}
          subtitle={`Terkumpul: ${formatIDR(summary?.grossWakaf || 0)}`}
          icon={Landmark}
          accent="gold"
        />
        <StatCard
          title="Jumlah Transaksi"
          value={Number(summary?.totalTransactions || 0)}
          format="number"
          subtitle={`${adm?.pendingTransactions || 0} menunggu verifikasi`}
          icon={ArrowLeftRight}
          accent="slate"
        />
        <StatCard
          title="Bantuan Tersalurkan"
          value={Number(summary?.totalDistributedAmount || 0)}
          subtitle={`${summary?.totalDistributionsCount || 0} penyaluran`}
          icon={Users}
          accent="gold"
        />
      </div>

      {/* Chart */}
      {summary?.chartSeries && (
        <div className="mt-6">
          <ZiswafChart series={summary.chartSeries} />
        </div>
      )}

      {/* Directory Muzakki & Mustahik */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-amanah p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Data Mustahik (Tersamar)</h2>
              <p className="text-xs text-slate-500">
                Kondisi ekonomi terenkripsi; dekripsi hanya untuk admin berwenang & tercatat di Log Audit.
              </p>
            </div>
            <PrivacyBadge label="Hifz al-Irdh" />
          </div>

          <div className="mt-4 space-y-3">
            {directory.mustahik.map((m) => (
              <div key={m.userId} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {m.anonymousAlias} <span className="font-normal text-slate-500">({m.maskedName})</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Asnaf: <span className="font-semibold uppercase">{m.asnafCategory}</span> · Email:{' '}
                      {m.maskedEmail}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      STATUS_STYLES[m.verificationStatus] || ''
                    }`}
                  >
                    {statusLabel(m.verificationStatus)}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleInspectSensitive('mustahik', m.userId)}
                    className="btn-outline py-1.5 px-3 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" /> Dekripsi Ter-audit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVerifyMustahik(m, 'verified')}
                    className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-[#044E32] hover:bg-emerald-100"
                  >
                    Verifikasi Layak
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card-amanah p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Data Muzakki (Tersamar)</h2>
              <p className="text-xs text-slate-500">Identitas muzakki disamarkan secara default.</p>
            </div>
            <PrivacyBadge label="Anonimitas" tone="gold" />
          </div>

          <div className="mt-4 space-y-3">
            {directory.muzakki.map((m) => (
              <div key={m.userId} className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {m.anonymousAlias} <span className="font-normal text-slate-500">({m.maskedName})</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {m.occupation || 'Muzakki'} · Email: {m.maskedEmail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleInspectSensitive('muzakki', m.userId)}
                    className="btn-outline py-1.5 px-3 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" /> Dekripsi Ter-audit
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RBAC & User Access Management */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card-amanah p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Pengaturan Hak Akses Pengguna (RBAC)</h2>
              <p className="text-xs text-slate-500">
                Hanya Admin berwenang yang dapat mengubah status aktif atau kewenangan akses data sensitif.
              </p>
            </div>
            <ShieldAlert className="h-5 w-5 text-[#044E32]" />
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">Alias</th>
                  <th className="py-2 pr-3">Peran</th>
                  <th className="py-2 pr-3">Sensitif</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersList.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-3 font-semibold text-slate-800">
                      {u.displayAlias}
                      <span className="block font-normal text-[11px] text-slate-400">{u.maskedEmail}</span>
                    </td>
                    <td className="py-2.5 pr-3 uppercase font-semibold text-slate-700">
                      {ROLE_LABELS[u.role] || u.role}
                    </td>
                    <td className="py-2.5 pr-3">
                      {u.role === 'admin' ? (
                        <button
                          type="button"
                          onClick={() => handleToggleUserAccess(u, 'sensitive')}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                            u.canViewSensitive
                              ? 'bg-emerald-50 text-[#044E32] border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {u.canViewSensitive ? 'Diizinkan' : 'Terbatas'}
                        </button>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggleUserAccess(u, 'active')}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                          u.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {u.isActive ? 'Aktif' : 'Nonaktif'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Privacy Deletion/Export Requests Queue */}
        <div className="card-amanah p-6">
          <h2 className="text-base font-bold text-slate-900">Antrean Permohonan Privasi</h2>
          <p className="text-xs text-slate-500">
            Kelola permohonan ekspor dan penghapusan/anonimisasi data pribadi pengguna.
          </p>

          <div className="mt-4 space-y-3">
            {privacyReqs.length === 0 && (
              <p className="text-sm text-slate-500">Belum ada permohonan privasi.</p>
            )}
            {privacyReqs.map((pr) => (
              <div key={pr.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-800">
                      {requestTypeLabel(pr.request_type)} · {pr.display_alias} ({pr.user_role})
                    </p>
                    <p className="mt-1 text-xs text-slate-600">{pr.reason}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(pr.created_at)}</p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      STATUS_STYLES[pr.status] || ''
                    }`}
                  >
                    {statusLabel(pr.status)}
                  </span>
                </div>

                {pr.status === 'pending' && (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleProcessPrivacy(pr.id, 'completed')}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#044E32] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Setujui & Anonimkan
                    </button>
                    <button
                      type="button"
                      onClick={() => handleProcessPrivacy(pr.id, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Tolak
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal Sensitive Data */}
      <Modal
        open={sensitiveModal.open}
        title={`Data Sensitif Terdekripsi (${sensitiveModal.data?.anonymousAlias || ''})`}
        onClose={() => setSensitiveModal({ open: false, data: null, type: '' })}
      >
        {sensitiveModal.data && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Akses dekripsi ini telah dicatat secara permanen ke dalam Audit Log sistem.
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Nama Lengkap</p>
                <p className="font-semibold text-slate-900">{sensitiveModal.data.fullName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">NIK</p>
                <p className="font-semibold text-slate-900">{sensitiveModal.data.nik || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Telepon</p>
                <p className="font-semibold text-slate-900">{sensitiveModal.data.phone || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="font-semibold text-slate-900">{sensitiveModal.data.email}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">Alamat</p>
              <p className="font-semibold text-slate-900">{sensitiveModal.data.address || '-'}</p>
            </div>
            {sensitiveModal.type === 'mustahik' && sensitiveModal.data.economicCondition && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <p className="text-xs font-bold uppercase text-[#044E32]">Kondisi Ekonomi Mustahik</p>
                <p>Penghasilan/bulan: {formatIDR(sensitiveModal.data.economicCondition.monthlyIncome)}</p>
                <p>Tanggungan: {sensitiveModal.data.economicCondition.dependents} jiwa</p>
                <p>Hunian: {sensitiveModal.data.economicCondition.housingStatus}</p>
                <p>Pekerjaan: {sensitiveModal.data.economicCondition.employmentStatus}</p>
                <p className="text-slate-600">{sensitiveModal.data.economicCondition.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
      <SuccessModal
        open={successModal.open}
        onClose={() => setSuccessModal({ ...successModal, open: false })}
        title={successModal.title}
        message={successModal.message}
        reference={successModal.reference}
        details={successModal.details}
      />
    </Layout>
  );
}
