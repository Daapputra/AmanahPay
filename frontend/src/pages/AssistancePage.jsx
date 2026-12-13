import React, { useEffect, useState } from 'react';
import { HandHeart, Lock, FileText, Eye, Send, CheckCircle2, XCircle } from 'lucide-react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import SuccessModal from '../components/SuccessModal';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatIDR, formatDateTime, groupCategoriesByType, STATUS_STYLES, statusLabel, requestTypeLabel } from '../utils/format';

export default function AssistancePage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [applications, setApplications] = useState([]);
  const [distributions, setDistributions] = useState([]);

  // Mustahik form state
  const [categoryId, setCategoryId] = useState('');
  const [requestedAmount, setRequestedAmount] = useState('1500000');
  const [urgencyLevel, setUrgencyLevel] = useState('tinggi');
  const [purposeSummary, setPurposeSummary] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState('900000');
  const [dependents, setDependents] = useState('3');
  const [housingStatus, setHousingStatus] = useState('Kontrak sederhana');
  const [employmentStatus, setEmploymentStatus] = useState('Pekerja lepas');
  const [economicNotes, setEconomicNotes] = useState('');
  const [supportingDoc, setSupportingDoc] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Admin modals
  const [sensitiveModal, setSensitiveModal] = useState({ open: false, data: null });
  const [distModal, setDistModal] = useState({ open: false, app: null, amount: '', method: 'Transfer Rekening Syariah', notes: '' });
  const [successModal, setSuccessModal] = useState({
    open: false,
    title: '',
    message: '',
    reference: null,
    details: [],
  });

  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  async function loadAll() {
    try {
      const [catRes, appRes, distRes] = await Promise.all([
        api.get('/transactions/categories'),
        api.get('/assistance'),
        api.get('/assistance/distributions/list'),
      ]);
      setCategories(catRes.categories);
      if (!categoryId && catRes.categories.length > 0) {
        setCategoryId(String(catRes.categories[0].id));
      }
      setApplications(appRes.applications);
      setDistributions(distRes.distributions);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSubmitApplication(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('categoryId', categoryId);
      fd.append('requestedAmount', requestedAmount);
      fd.append('urgencyLevel', urgencyLevel);
      fd.append('purposeSummary', purposeSummary);
      fd.append('monthlyIncome', monthlyIncome);
      fd.append('dependents', dependents);
      fd.append('housingStatus', housingStatus);
      fd.append('employmentStatus', employmentStatus);
      fd.append('economicNotes', economicNotes);
      if (supportingDoc) {
        fd.append('supportingDoc', supportingDoc);
      }
      const res = await api.post('/assistance', fd);
      const selectedCat = categories.find((c) => String(c.id) === String(categoryId));
      setFeedback(res.message);
      setSuccessModal({
        open: true,
        title: 'Pengajuan Bantuan Berhasil Dikirim',
        message:
          'Permohonan Anda telah tercatat. Informasi kondisi ekonomi dan dokumen pendukung dienkripsi AES-256-GCM dan tidak ditampilkan ke publik.',
        reference: { label: 'Kode Pengajuan', value: res.application?.application_code },
        details: [
          { label: 'Program Bantuan', value: selectedCat?.name || '-' },
          { label: 'Nominal Diajukan', value: formatIDR(requestedAmount), highlight: true },
          { label: 'Tingkat Urgensi', value: urgencyLevel.toUpperCase() },
          { label: 'Status', value: statusLabel(res.application?.status || 'submitted') },
        ],
      });
      setPurposeSummary('');
      setEconomicNotes('');
      setSupportingDoc(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleInspectSensitive(appId) {
    setError('');
    try {
      const res = await api.get(`/assistance/${appId}/sensitive`);
      setSensitiveModal({ open: true, data: res.sensitiveDetails });
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDownloadDoc(app) {
    setError('');
    try {
      await api.downloadBlob(`/assistance/${app.id}/document`, app.supportingDocName || `dokumen-${app.applicationCode}`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleReview(app, status) {
    setError('');
    try {
      const res = await api.patch(`/assistance/${app.id}/review`, {
        status,
        reviewNotes: `Keputusan admin: ${statusLabel(status)}`,
      });
      setFeedback(res.message);
      setSuccessModal({
        open: true,
        title: status === 'approved' ? 'Pengajuan Bantuan Disetujui' : 'Pengajuan Bantuan Ditolak',
        message:
          status === 'approved'
            ? 'Pengajuan telah disetujui dan siap untuk tahap penyaluran dana kepada mustahik.'
            : 'Status penolakan telah disimpan dan tercatat pada Log Audit.',
        reference: { label: 'Kode Pengajuan', value: app.applicationCode },
        details: [
          { label: 'Pemohon', value: app.mustahikDisplay },
          { label: 'Program', value: app.categoryName },
          { label: 'Nominal Diajukan', value: formatIDR(app.requestedAmount), highlight: true },
          { label: 'Status Baru', value: statusLabel(status) },
        ],
      });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDistribute(e) {
    e.preventDefault();
    setError('');
    try {
      const targetApp = distModal.app;
      const amt = Number(distModal.amount);
      const method = distModal.method;
      const res = await api.post(`/assistance/${targetApp.id}/distribute`, {
        amount: amt,
        disbursementMethod: method,
        notes: distModal.notes,
      });
      setFeedback(res.message);
      setDistModal({ open: false, app: null, amount: '', method: 'Transfer Rekening Syariah', notes: '' });
      setSuccessModal({
        open: true,
        title: 'Dana Bantuan Berhasil Disalurkan',
        message:
          'Penyaluran bantuan telah dicatat secara permanen dan memperbarui statistik penyaluran ZISWAF.',
        reference: { label: 'Kode Penyaluran', value: res.distribution?.distribution_code },
        details: [
          { label: 'Kode Pengajuan', value: targetApp.applicationCode },
          { label: 'Penerima', value: targetApp.mustahikDisplay },
          { label: 'Nominal Disalurkan', value: formatIDR(amt), highlight: true },
          { label: 'Metode', value: method },
          { label: 'Status', value: statusLabel('disbursed') },
        ],
      });
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Layout
      title="Pengajuan & Penyaluran Bantuan"
      subtitle={
        user?.role === 'mustahik'
          ? 'Ajukan bantuan zakat dengan perlindungan data ekonomi terenkripsi AES-256-GCM'
          : 'Verifikasi pengajuan mustahik secara amanah dan kelola penyaluran dana ZISWAF'
      }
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

      {/* Mustahik Application Form */}
      {user?.role === 'mustahik' && (
        <div className="card-amanah mb-8 p-6">
          <div className="flex items-center gap-2.5">
            <HandHeart className="h-5 w-5 text-[#044E32]" />
            <h2 className="text-base font-bold text-slate-900">Ajukan Bantuan Baru</h2>
          </div>

          <form onSubmit={handleSubmitApplication} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Program Bantuan</label>
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="input-amanah">
                  {groupCategoriesByType(categories).map((group) => (
                    <optgroup key={group.type} label={group.label}>
                      {group.items.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nominal Dibutuhkan (Rp)</label>
                <input
                  type="number"
                  min={50000}
                  required
                  value={requestedAmount}
                  onChange={(e) => setRequestedAmount(e.target.value)}
                  className="input-amanah"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tingkat Urgensi</label>
                <select value={urgencyLevel} onChange={(e) => setUrgencyLevel(e.target.value)} className="input-amanah">
                  <option value="normal">Normal</option>
                  <option value="tinggi">Tinggi</option>
                  <option value="darurat">Darurat</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tujuan Pengajuan Bantuan *</label>
              <input
                type="text"
                required
                value={purposeSummary}
                onChange={(e) => setPurposeSummary(e.target.value)}
                placeholder="Contoh: Biaya pendidikan anak & kebutuhan pangan pokok"
                className="input-amanah"
              />
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
              <p className="text-xs font-bold text-[#044E32]">
                Kondisi Ekonomi untuk Verifikasi (Dienkripsi AES-256-GCM)
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Penghasilan/Bln (Rp)</label>
                  <input
                    type="number"
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(e.target.value)}
                    className="input-amanah"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tanggungan</label>
                  <input
                    type="number"
                    value={dependents}
                    onChange={(e) => setDependents(e.target.value)}
                    className="input-amanah"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Status Hunian</label>
                  <input
                    type="text"
                    value={housingStatus}
                    onChange={(e) => setHousingStatus(e.target.value)}
                    className="input-amanah"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Pekerjaan</label>
                  <input
                    type="text"
                    value={employmentStatus}
                    onChange={(e) => setEmploymentStatus(e.target.value)}
                    className="input-amanah"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">Keterangan Kondisi Ekonomi</label>
                <textarea
                  rows={2}
                  value={economicNotes}
                  onChange={(e) => setEconomicNotes(e.target.value)}
                  className="input-amanah"
                  placeholder="Jelaskan kondisi keluarga secara singkat untuk verifikasi amil"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Dokumen Pendukung (PDF/JPG/PNG, maks. 5MB — Disimpan di Penyimpanan Privat)
                </label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setSupportingDoc(e.target.files?.[0] || null)}
                  className="text-xs text-slate-600"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-emerald">
              <Lock className="h-4 w-4" />
              {submitting ? 'Mengenkripsi & Mengirim...' : 'Kirim Pengajuan Bantuan'}
            </button>
          </form>
        </div>
      )}

      {/* Applications List */}
      <div className="card-amanah p-6">
        <h2 className="text-base font-bold text-slate-900">
          {user?.role === 'mustahik' ? 'Daftar Pengajuan Saya' : 'Antrean Verifikasi Pengajuan Bantuan'}
        </h2>
        <div className="mt-4 space-y-4">
          {applications.map((app) => (
            <div key={app.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{app.applicationCode}</span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
                      Urgensi: {app.urgencyLevel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Pemohon: {app.mustahikDisplay} · Kategori: {app.categoryName}
                  </p>
                  <p className="mt-2 text-sm text-slate-800">{app.purposeSummary}</p>
                  <p className="mt-1 text-sm font-bold text-[#044E32]">{formatIDR(app.requestedAmount)}</p>
                </div>

                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    STATUS_STYLES[app.status] || ''
                  }`}
                >
                  {statusLabel(app.status)}
                </span>
              </div>

              {user?.role === 'mustahik' && app.economicCondition && (
                <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  Penghasilan: {formatIDR(app.economicCondition.monthlyIncome)} · Tanggungan:{' '}
                  {app.economicCondition.dependents} · {app.economicCondition.housingStatus}
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {app.hasSupportingDoc && (
                  <button
                    type="button"
                    onClick={() => handleDownloadDoc(app)}
                    className="btn-outline py-1.5 px-3 text-xs"
                  >
                    <FileText className="h-3.5 w-3.5" /> Dokumen ({app.supportingDocName})
                  </button>
                )}

                {user?.role === 'admin' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleInspectSensitive(app.id)}
                      className="btn-outline py-1.5 px-3 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" /> Dekripsi Kondisi Ekonomi (Ter-audit)
                    </button>

                    {['submitted', 'under_review'].includes(app.status) && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleReview(app, 'approved')}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#044E32] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#088F5A]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReview(app, 'rejected')}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Tolak
                        </button>
                      </>
                    )}

                    {app.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() =>
                          setDistModal({
                            open: true,
                            app,
                            amount: String(app.requestedAmount),
                            method: 'Transfer Rekening Syariah',
                            notes: `Penyaluran untuk ${app.applicationCode}`,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-[#D4A017] px-3 py-1.5 text-xs font-bold text-slate-900"
                      >
                        <Send className="h-3.5 w-3.5" /> Salurkan Dana
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Distributions History */}
      <div className="mt-8 card-amanah p-6">
        <h2 className="text-base font-bold text-slate-900">Riwayat Penyaluran Bantuan</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-4">Kode</th>
                <th className="py-2 pr-4">Penerima</th>
                <th className="py-2 pr-4">Program</th>
                <th className="py-2 pr-4">Nominal</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Tanggal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {distributions.map((d) => (
                <tr key={d.id}>
                  <td className="py-3 pr-4 font-bold text-slate-900">{d.distributionCode}</td>
                  <td className="py-3 pr-4 text-xs text-slate-600">{d.mustahikDisplay}</td>
                  <td className="py-3 pr-4 text-slate-700">{d.categoryName}</td>
                  <td className="py-3 pr-4 font-bold text-[#044E32]">{formatIDR(d.amount)}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        STATUS_STYLES[d.disbursementStatus] || ''
                      }`}
                    >
                      {statusLabel(d.disbursementStatus)}
                    </span>
                  </td>
                  <td className="py-3 text-xs text-slate-500">{formatDateTime(d.disbursedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sensitive Economic Details Modal */}
      <Modal
        open={sensitiveModal.open}
        title={`Dekripsi Kondisi Ekonomi (${sensitiveModal.data?.applicationCode || ''})`}
        onClose={() => setSensitiveModal({ open: false, data: null })}
      >
        {sensitiveModal.data && (
          <div className="space-y-3 text-sm">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              Prinsip Larangan Tajassus: Akses dekripsi data sensitif mustahik ini tercatat dalam Log Audit.
            </div>
            <p>
              <span className="text-slate-500">Nama:</span>{' '}
              <span className="font-bold text-slate-900">{sensitiveModal.data.fullName}</span> (
              {sensitiveModal.data.anonymousAlias})
            </p>
            <p>
              <span className="text-slate-500">NIK:</span> {sensitiveModal.data.nik || '-'}
            </p>
            <p>
              <span className="text-slate-500">Alamat:</span> {sensitiveModal.data.address || '-'}
            </p>
            {sensitiveModal.data.economicCondition && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                <p className="font-bold text-[#044E32]">Detail Ekonomi:</p>
                <p>Penghasilan/bulan: {formatIDR(sensitiveModal.data.economicCondition.monthlyIncome)}</p>
                <p>Jumlah Tanggungan: {sensitiveModal.data.economicCondition.dependents} jiwa</p>
                <p>Hunian: {sensitiveModal.data.economicCondition.housingStatus}</p>
                <p>Pekerjaan: {sensitiveModal.data.economicCondition.employmentStatus}</p>
                <p className="text-slate-600">{sensitiveModal.data.economicCondition.notes}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Distribution Modal */}
      <Modal
        open={distModal.open}
        title={`Salurkan Bantuan (${distModal.app?.applicationCode || ''})`}
        onClose={() => setDistModal({ open: false, app: null, amount: '', method: '', notes: '' })}
      >
        <form onSubmit={handleDistribute} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nominal Penyaluran (Rp)</label>
            <input
              type="number"
              required
              min={10000}
              value={distModal.amount}
              onChange={(e) => setDistModal({ ...distModal, amount: e.target.value })}
              className="input-amanah"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Metode Penyaluran</label>
            <input
              type="text"
              required
              value={distModal.method}
              onChange={(e) => setDistModal({ ...distModal, method: e.target.value })}
              className="input-amanah"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Penyaluran</label>
            <textarea
              rows={2}
              value={distModal.notes}
              onChange={(e) => setDistModal({ ...distModal, notes: e.target.value })}
              className="input-amanah"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="submit" className="btn-emerald">
              Konfirmasi Penyaluran
            </button>
          </div>
        </form>
      </Modal>

      <SuccessModal
        open={successModal.open}
        onClose={() => setSuccessModal((prev) => ({ ...prev, open: false }))}
        title={successModal.title}
        message={successModal.message}
        reference={successModal.reference}
        details={successModal.details}
      />
    </Layout>
  );
}
