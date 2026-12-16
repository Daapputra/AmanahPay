import React, { useEffect, useRef, useState } from 'react';
import {
  HandHeart,
  Lock,
  FileText,
  Eye,
  Send,
  CheckCircle2,
  XCircle,
  UploadCloud,
  Trash2,
  RefreshCw,
  AlertTriangle,
  Scale,
  Clock,
} from 'lucide-react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import SuccessModal from '../components/SuccessModal';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatIDR,
  formatDateTime,
  formatThousandID,
  parseDigitsToNumber,
  STATUS_STYLES,
  statusLabel,
} from '../utils/format';

const ASNAF_OPTIONS = [
  {
    value: 'fakir',
    label: 'Fakir',
    isZakatAsnaf: true,
    desc: 'Tidak memiliki harta maupun penghasilan tetap sehingga tidak mampu memenuhi kebutuhan pokok dasar.',
  },
  {
    value: 'miskin',
    label: 'Miskin',
    isZakatAsnaf: true,
    desc: 'Memiliki penghasilan atau pekerjaan, namun belum mencukupi kebutuhan dasar keluarga secara layak.',
  },
  {
    value: 'gharimin',
    label: 'Gharimin (Terlilit Utang)',
    isZakatAsnaf: true,
    desc: 'Menanggung beban utang untuk kebutuhan hidup mendesak yang halal dan tidak sanggup melunasinya.',
  },
  {
    value: 'ibnu_sabil',
    label: 'Ibnu Sabil (Musafir)',
    isZakatAsnaf: true,
    desc: 'Musafir dalam perjalanan yang bukan maksiat dan kehabisan bekal di tengah perjalanan.',
  },
  {
    value: 'mualaf',
    label: 'Mualaf',
    isZakatAsnaf: true,
    desc: 'Saudara yang baru memeluk Islam dan membutuhkan penguatan ekonomi maupun dukungan sosial.',
  },
  {
    value: 'fisabilillah',
    label: 'Fisabilillah',
    isZakatAsnaf: true,
    desc: 'Pejuang dakwah, pengajar agama, atau pendidik di jalan Allah yang membutuhkan dukungan operasional.',
  },
  {
    value: 'non_asnaf',
    label: 'Umum / Non-Asnaf (Khusus Infak & Sedekah)',
    isZakatAsnaf: false,
    desc: 'Kebutuhan sosial/darurat di luar 8 golongan asnaf zakat (disalurkan dari Dana Infak, Sedekah, atau Wakaf).',
  },
];

const FUNDING_SOURCES = [
  { value: 'zakat', label: 'Dana Zakat', hint: 'Khusus 8 Asnaf (QS. At-Taubah: 60)' },
  { value: 'infak', label: 'Dana Infak', hint: 'Pendidikan, kesehatan & dakwah' },
  { value: 'sedekah', label: 'Dana Sedekah', hint: 'Pangan, bencana & kemanusiaan umum' },
  { value: 'wakaf', label: 'Wakaf Produktif', hint: 'Modal UMKM & sarana berkelanjutan' },
];

const FUNDING_SOURCE_LABEL = Object.fromEntries(FUNDING_SOURCES.map((f) => [f.value, f.label]));

function asnafLabel(value) {
  const found = ASNAF_OPTIONS.find((a) => a.value === value);
  if (found) return found.label;
  if (value === 'fakir_miskin') return 'Fakir / Miskin';
  return value || '-';
}

function isValidZakatAsnaf(value) {
  return ['fakir', 'miskin', 'amil', 'mualaf', 'riqab', 'gharimin', 'fisabilillah', 'ibnu_sabil', 'fakir_miskin'].includes(
    String(value || '').toLowerCase()
  );
}

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AssistancePage() {
  const { user, profile } = useAuth();
  const fileInputRef = useRef(null);
  const [programs, setPrograms] = useState([]);
  const [applications, setApplications] = useState([]);
  const [distributions, setDistributions] = useState([]);

  // Mustahik form state
  const [programCode, setProgramCode] = useState('');
  const [asnafCategory, setAsnafCategory] = useState('miskin');
  const [requestedAmountDisplay, setRequestedAmountDisplay] = useState('1.500.000');
  const [urgencyLevel, setUrgencyLevel] = useState('tinggi');
  const [purposeSummary, setPurposeSummary] = useState('');
  const [monthlyIncomeDisplay, setMonthlyIncomeDisplay] = useState('900.000');
  const [dependents, setDependents] = useState('3');
  const [housingStatus, setHousingStatus] = useState('Kontrak sederhana');
  const [employmentStatus, setEmploymentStatus] = useState('Pekerja lepas');
  const [economicNotes, setEconomicNotes] = useState('');
  const [supportingDoc, setSupportingDoc] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Admin modals & saldo sumber kas real-time
  const [fundBalances, setFundBalances] = useState(null);
  const [sensitiveModal, setSensitiveModal] = useState({ open: false, data: null });
  const [decisionModal, setDecisionModal] = useState({
    open: false,
    app: null,
    decision: 'approve_disburse',
    fundingSource: 'zakat',
    approvedAmountDisplay: '',
    disbursementMethod: 'Transfer Rekening Syariah',
    reviewNotes: '',
    processing: false,
  });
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
      const reqs = [
        api.get('/assistance/programs'),
        api.get('/assistance'),
        api.get('/assistance/distributions/list'),
      ];
      if (user?.role === 'admin') {
        reqs.push(api.get('/assistance/fund-balances'));
      }
      const [progRes, appRes, distRes, balRes] = await Promise.all(reqs);
      setPrograms(progRes.programs || []);
      if (!programCode && progRes.programs?.length > 0) {
        setProgramCode(progRes.programs[0].code);
      }
      setApplications(appRes.applications || []);
      setDistributions(distRes.distributions || []);
      if (balRes?.balances) {
        setFundBalances(balRes.balances);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (profile?.asnafCategory && ASNAF_OPTIONS.some((a) => a.value === profile.asnafCategory)) {
      setAsnafCategory(profile.asnafCategory);
    }
  }, [profile]);

  function handleSelectSupportingFile(file) {
    if (!file) return;
    setError('');
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    const ext = (file.name || '').toLowerCase();
    const validExt =
      ext.endsWith('.pdf') || ext.endsWith('.jpg') || ext.endsWith('.jpeg') || ext.endsWith('.png');
    if (!allowedTypes.includes(file.type) && !validExt) {
      setError('Format file tidak didukung. Pilih dokumen PDF, JPG, atau PNG.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran file melebihi batas maksimal 5 MB.');
      return;
    }
    setSupportingDoc(file);
  }

  function handleClearFile() {
    setSupportingDoc(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleSubmitApplication(e) {
    e.preventDefault();
    setError('');
    setFeedback('');

    const numericRequested = parseDigitsToNumber(requestedAmountDisplay);
    const numericIncome = parseDigitsToNumber(monthlyIncomeDisplay);

    if (!Number.isInteger(numericRequested) || numericRequested < 50000) {
      setError('Nominal pengajuan minimal Rp 50.000.');
      return;
    }

    const selectedProgram = programs.find((p) => p.code === programCode);
    if (!selectedProgram) {
      setError('Program bantuan wajib dipilih.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('programCode', selectedProgram.code);
      fd.append('assistanceProgram', selectedProgram.name);
      fd.append('categoryId', String(selectedProgram.defaultCategoryId));
      fd.append('asnafCategory', asnafCategory);
      fd.append('requestedAmount', String(numericRequested));
      fd.append('urgencyLevel', urgencyLevel);
      fd.append('purposeSummary', purposeSummary);
      fd.append('monthlyIncome', String(numericIncome));
      fd.append('dependents', dependents);
      fd.append('housingStatus', housingStatus);
      fd.append('employmentStatus', employmentStatus);
      fd.append('economicNotes', economicNotes);
      if (supportingDoc) {
        fd.append('supportingDoc', supportingDoc);
      }
      const res = await api.post('/assistance', fd);
      setFeedback(res.message);
      setSuccessModal({
        open: true,
        title: 'Pengajuan Bantuan Berhasil Dikirim',
        message:
          'Permohonan Anda telah tercatat. Seluruh informasi kondisi ekonomi dan dokumen pendukung telah dienkripsi AES-256-GCM dan tidak ditampilkan ke publik.',
        reference: { label: 'Kode Pengajuan', value: res.application?.application_code },
        details: [
          { label: 'Program Bantuan', value: selectedProgram.name },
          { label: 'Kategori Asnaf', value: asnafLabel(asnafCategory) },
          { label: 'Nominal Dibutuhkan', value: formatIDR(numericRequested), highlight: true },
          { label: 'Tingkat Urgensi', value: urgencyLevel.toUpperCase() },
          { label: 'Status', value: statusLabel(res.application?.status || 'submitted') },
        ],
      });
      setPurposeSummary('');
      setEconomicNotes('');
      handleClearFile();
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
      await api.downloadBlob(
        `/assistance/${app.id}/document`,
        app.supportingDocName || `dokumen-${app.applicationCode}`
      );
    } catch (err) {
      setError(err.message);
    }
  }

  async function openDecisionModal(app) {
    // Segarkan sisa saldo real-time tiap kali modal verifikasi dibuka
    let latestBalances = fundBalances;
    try {
      const balRes = await api.get('/assistance/fund-balances');
      if (balRes?.balances) {
        latestBalances = balRes.balances;
        setFundBalances(balRes.balances);
      }
    } catch {
      // pakai cache terakhir jika gagal
    }

    const preferredSource = isValidZakatAsnaf(app.asnafCategory)
      ? app.ziswafType || 'zakat'
      : 'infak';

    setDecisionModal({
      open: true,
      app,
      decision: 'approve_disburse',
      fundingSource: preferredSource,
      approvedAmountDisplay: formatThousandID(app.requestedAmount),
      disbursementMethod: 'Transfer Rekening Syariah',
      reviewNotes: '',
      processing: false,
    });
  }

  async function handleSubmitDecision(e) {
    e.preventDefault();
    if (!decisionModal.app) return;
    setError('');
    setFeedback('');

    const targetApp = decisionModal.app;
    const isApprove = decisionModal.decision === 'approve_disburse';
    const approvedAmount = parseDigitsToNumber(decisionModal.approvedAmountDisplay);

    if (isApprove && (!Number.isInteger(approvedAmount) || approvedAmount < 10000)) {
      setError('Nominal yang diajukan minimal Rp 10.000.');
      return;
    }

    setDecisionModal((prev) => ({ ...prev, processing: true }));
    try {
      const res = await api.post(`/assistance/${targetApp.id}/decide`, {
        decision: decisionModal.decision,
        fundingSource: decisionModal.fundingSource,
        approvedAmount,
        disbursementMethod: decisionModal.disbursementMethod,
        reviewNotes: decisionModal.reviewNotes,
      });

      setFeedback(res.message);
      setDecisionModal((prev) => ({ ...prev, open: false, app: null, processing: false }));

      if (isApprove) {
        setSuccessModal({
          open: true,
          title: 'Pengajuan Disetujui & Dana Tersalurkan',
          message:
            'Penyaluran dari sumber kas syariah telah dicatat permanen dan langsung memperbarui grafik statistik di Dasbor Admin maupun Halaman Publik.',
          reference: { label: 'Kode Penyaluran', value: res.distribution?.distribution_code },
          details: [
            { label: 'No. Pengajuan', value: targetApp.applicationCode },
            { label: 'Program Bantuan', value: targetApp.assistanceProgram },
            { label: 'Sumber Dana Kas', value: FUNDING_SOURCE_LABEL[decisionModal.fundingSource] || decisionModal.fundingSource },
            { label: 'Nominal yang Diajukan', value: formatIDR(approvedAmount), highlight: true },
            { label: 'Status', value: statusLabel('disbursed') },
          ],
        });
      } else {
        setSuccessModal({
          open: true,
          title: 'Pengajuan Bantuan Ditolak',
          message: 'Keputusan penolakan dan catatan amil telah disimpan serta dicatat pada Log Audit.',
          reference: { label: 'No. Pengajuan', value: targetApp.applicationCode },
          details: [
            { label: 'Pemohon', value: targetApp.mustahikDisplay },
            { label: 'Program Bantuan', value: targetApp.assistanceProgram },
            { label: 'Status', value: statusLabel('rejected') },
          ],
        });
      }

      await loadAll();
    } catch (err) {
      setError(err.message);
      setDecisionModal((prev) => ({ ...prev, processing: false }));
    }
  }

  const selectedProgramObj = programs.find((p) => p.code === programCode);
  const parsedApprovedAmount = parseDigitsToNumber(decisionModal.approvedAmountDisplay);
  const selectedSourceAvailable =
    fundBalances && decisionModal.fundingSource
      ? Number(fundBalances[decisionModal.fundingSource]?.available ?? 0)
      : 0;
  const isInsufficientBalance =
    decisionModal.open &&
    decisionModal.decision === 'approve_disburse' &&
    Boolean(fundBalances) &&
    (selectedSourceAvailable <= 0 || parsedApprovedAmount > selectedSourceAvailable);

  const showShariaZakatWarning =
    decisionModal.open &&
    decisionModal.decision === 'approve_disburse' &&
    decisionModal.fundingSource === 'zakat' &&
    decisionModal.app &&
    (!isValidZakatAsnaf(decisionModal.app.asnafCategory) ||
      String(decisionModal.app.assistanceProgram || '').toLowerCase().includes('air bersih'));

  return (
    <Layout
      title="Pengajuan & Penyaluran Bantuan"
      subtitle={
        user?.role === 'mustahik'
          ? 'Ajukan program bantuan dengan perlindungan data ekonomi terenkripsi AES-256-GCM'
          : 'Verifikasi kelayakan mustahik, tentukan sumber kas syariah, dan salurkan bantuan secara amanah'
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Program Penyaluran Bantuan
                </label>
                <select
                  value={programCode}
                  onChange={(e) => setProgramCode(e.target.value)}
                  className="input-amanah"
                >
                  {programs.map((prog) => (
                    <option key={prog.code} value={prog.code}>
                      {prog.name}
                    </option>
                  ))}
                </select>
                {selectedProgramObj && (
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                    {selectedProgramObj.description}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Kategori Asnaf (Kelayakan Syariah)
                </label>
                <select
                  value={asnafCategory}
                  onChange={(e) => setAsnafCategory(e.target.value)}
                  className="input-amanah"
                >
                  {ASNAF_OPTIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                  {ASNAF_OPTIONS.find((a) => a.value === asnafCategory)?.desc}
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Nominal Dibutuhkan (Rp)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={requestedAmountDisplay}
                    onChange={(e) => setRequestedAmountDisplay(formatThousandID(e.target.value))}
                    placeholder="500.000"
                    className="input-amanah pl-12 font-semibold tabular-nums text-slate-900"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500">Minimal Rp 50.000</p>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Tingkat Urgensi
                </label>
                <select
                  value={urgencyLevel}
                  onChange={(e) => setUrgencyLevel(e.target.value)}
                  className="input-amanah"
                >
                  <option value="normal">Normal</option>
                  <option value="tinggi">Tinggi</option>
                  <option value="darurat">Darurat</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Tujuan Pengajuan Bantuan *
              </label>
              <input
                type="text"
                required
                value={purposeSummary}
                onChange={(e) => setPurposeSummary(e.target.value)}
                placeholder="Contoh: Biaya pendidikan semester genap & kebutuhan pangan pokok keluarga"
                className="input-amanah"
              />
            </div>

            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <p className="text-xs font-bold text-[#044E32]">
                Kondisi Ekonomi untuk Verifikasi (Dienkripsi AES-256-GCM)
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Penghasilan/Bln (Rp)
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate-500">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={monthlyIncomeDisplay}
                      onChange={(e) => setMonthlyIncomeDisplay(formatThousandID(e.target.value))}
                      placeholder="900.000"
                      className="input-amanah pl-12 font-semibold tabular-nums text-slate-900"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Jumlah Tanggungan
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={dependents}
                    onChange={(e) => setDependents(e.target.value)}
                    className="input-amanah"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Status Hunian
                  </label>
                  <input
                    type="text"
                    value={housingStatus}
                    onChange={(e) => setHousingStatus(e.target.value)}
                    className="input-amanah"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Pekerjaan
                  </label>
                  <input
                    type="text"
                    value={employmentStatus}
                    onChange={(e) => setEmploymentStatus(e.target.value)}
                    className="input-amanah"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Keterangan Kondisi Ekonomi
                </label>
                <textarea
                  rows={2}
                  value={economicNotes}
                  onChange={(e) => setEconomicNotes(e.target.value)}
                  className="input-amanah"
                  placeholder="Jelaskan kondisi keluarga secara singkat untuk verifikasi amil"
                />
              </div>

              {/* Custom File Upload Dropzone Bahasa Indonesia */}
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-slate-700">
                  Dokumen Pendukung (Disimpan Aman di Penyimpanan Privat)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => handleSelectSupportingFile(e.target.files?.[0] || null)}
                  className="hidden"
                />

                {!supportingDoc ? (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      handleSelectSupportingFile(e.dataTransfer.files?.[0] || null);
                    }}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition ${
                      isDragging
                        ? 'border-[#088F5A] bg-emerald-50/90'
                        : 'border-emerald-700/25 bg-white/80 hover:border-emerald-600 hover:bg-white'
                    }`}
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#044E32]">
                      <UploadCloud className="h-5 w-5" />
                    </div>
                    <p className="mt-2.5 text-xs font-semibold text-slate-800 sm:text-sm">
                      Klik untuk memilih dokumen atau seret file ke sini
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      PDF, JPG, PNG — Maks. 5MB (mis. SKTM, KTP, atau surat rujukan)
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-white px-4 py-3 shadow-sm">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#044E32]">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                          {supportingDoc.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatFileSize(supportingDoc.size)} · Siap diunggah ke penyimpanan privat
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#088F5A]/50 hover:bg-emerald-50"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Ganti
                      </button>
                      <button
                        type="button"
                        onClick={handleClearFile}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Hapus
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-emerald">
              <Lock className="h-4 w-4" />
              {submitting ? 'Mengenkripsi & Mengirim...' : 'Kirim Pengajuan Bantuan'}
            </button>
          </form>
        </div>
      )}

      {/* Mustahik History Table: Riwayat Pengajuan Bantuan Saya */}
      {user?.role === 'mustahik' ? (
        <div className="card-amanah p-6">
          <h2 className="text-base font-bold text-slate-900">Riwayat Pengajuan Bantuan Saya</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Pantau status verifikasi amil, nominal yang disetujui, serta catatan penyaluran bantuan Anda.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4">No. Pengajuan</th>
                  <th className="py-2.5 pr-4">Program Bantuan</th>
                  <th className="py-2.5 pr-4">Kategori Asnaf</th>
                  <th className="py-2.5 pr-4">Nominal Diajukan</th>
                  <th className="py-2.5 pr-4">Nominal Disetujui Admin</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Catatan Amil</th>
                  <th className="py-2.5">Dokumen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-xs text-slate-500">
                      Belum ada pengajuan bantuan yang Anda kirimkan.
                    </td>
                  </tr>
                )}
                {applications.map((app) => (
                  <tr key={app.id}>
                    <td className="py-3 pr-4 font-bold text-slate-900 whitespace-nowrap">
                      {app.applicationCode}
                      <span className="block text-[11px] font-normal text-slate-400">
                        {formatDateTime(app.createdAt)}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="font-semibold text-slate-800">{app.assistanceProgram}</span>
                      <span className="block text-[11px] text-slate-500">{app.purposeSummary}</span>
                    </td>
                    <td className="py-3 pr-4 text-xs font-medium text-slate-700">
                      {asnafLabel(app.asnafCategory)}
                    </td>
                    <td className="py-3 pr-4 font-semibold tabular-nums text-slate-800 whitespace-nowrap">
                      {formatIDR(app.requestedAmount)}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      {app.approvedAmount ? (
                        <div>
                          <span className="font-bold tabular-nums text-[#044E32]">
                            {formatIDR(app.approvedAmount)}
                          </span>
                          {app.fundingSourceType && (
                            <span className="block text-[10px] font-semibold uppercase text-[#8A6508]">
                              {FUNDING_SOURCE_LABEL[app.fundingSourceType] || app.fundingSourceType}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_STYLES[app.status] || ''
                        }`}
                      >
                        {statusLabel(app.status)}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600 max-w-xs">
                      <span>{app.reviewNotes || '-'}</span>
                      {app.reviewedAt && (
                        <span className="mt-0.5 block text-[10px] text-slate-400">
                          Diproses: {formatDateTime(app.reviewedAt)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 whitespace-nowrap">
                      {app.hasSupportingDoc ? (
                        <button
                          type="button"
                          onClick={() => handleDownloadDoc(app)}
                          className="btn-outline py-1 px-2.5 text-xs"
                        >
                          <FileText className="h-3.5 w-3.5" /> Unduh
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Admin Applications Verification Queue */
        <div className="card-amanah p-6">
          <h2 className="text-base font-bold text-slate-900">Antrean Verifikasi Pengajuan Bantuan</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Tinjau pengajuan mustahik secara amanah, dekripsi kondisi ekonomi dengan jejak audit, lalu
            tentukan keputusan dan sumber kas syariah.
          </p>

          <div className="mt-4 space-y-4">
            {applications.map((app) => (
              <div key={app.id} className="rounded-xl border border-slate-200 p-4 transition hover:border-emerald-900/20">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{app.applicationCode}</span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
                        Urgensi: {app.urgencyLevel}
                      </span>
                      <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#044E32]">
                        Asnaf: {asnafLabel(app.asnafCategory)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Pemohon: {app.mustahikDisplay} · Program:{' '}
                      <strong className="text-slate-700">{app.assistanceProgram}</strong>
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                      <Clock className="h-3.5 w-3.5 text-[#088F5A]" />
                      <span>Diajukan: {formatDateTime(app.createdAt)}</span>
                      {app.reviewedAt && (
                        <span className="text-slate-400">
                          · Diproses: {formatDateTime(app.reviewedAt)}
                        </span>
                      )}
                    </p>
                    <p className="mt-2 text-sm text-slate-800">{app.purposeSummary}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-4 text-xs">
                      <span className="font-bold tabular-nums text-[#044E32]">
                        Diajukan: {formatIDR(app.requestedAmount)}
                      </span>
                      {app.approvedAmount && (
                        <span className="font-bold tabular-nums text-[#8A6508]">
                          Disalurkan: {formatIDR(app.approvedAmount)} (
                          {FUNDING_SOURCE_LABEL[app.fundingSourceType] || app.fundingSourceType})
                        </span>
                      )}
                    </div>
                    {app.reviewNotes && (
                      <p className="mt-1.5 text-xs text-slate-500">Catatan Amil: {app.reviewNotes}</p>
                    )}
                  </div>

                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      STATUS_STYLES[app.status] || ''
                    }`}
                  >
                    {statusLabel(app.status)}
                  </span>
                </div>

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

                  <button
                    type="button"
                    onClick={() => handleInspectSensitive(app.id)}
                    className="btn-outline py-1.5 px-3 text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" /> Dekripsi Kondisi Ekonomi (Ter-audit)
                  </button>

                  {['submitted', 'under_review', 'approved'].includes(app.status) && (
                    <button
                      type="button"
                      onClick={() => openDecisionModal(app)}
                      className="btn-emerald py-1.5 px-3.5 text-xs"
                    >
                      <Scale className="h-3.5 w-3.5" /> Verifikasi & Tentukan Sumber Kas
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Distributions History */}
      <div className="mt-8 card-amanah p-6">
        <h2 className="text-base font-bold text-slate-900">Riwayat Penyaluran Bantuan</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-4">Kode</th>
                <th className="py-2 pr-4">Mustahik</th>
                <th className="py-2 pr-4">Sumber Kas & Program</th>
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
                  <td className="py-3 pr-4">
                    <span className="font-semibold text-slate-800">
                      {FUNDING_SOURCE_LABEL[d.ziswafType] || d.ziswafType}
                    </span>
                    <span className="block text-[11px] text-slate-500">{d.categoryName}</span>
                  </td>
                  <td className="py-3 pr-4 font-bold tabular-nums text-[#044E32]">
                    {formatIDR(d.amount)}
                  </td>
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
              <span className="text-slate-500">Kategori Asnaf:</span>{' '}
              <span className="font-semibold text-[#044E32]">
                {asnafLabel(sensitiveModal.data.asnafCategory)}
              </span>
            </p>
            <p>
              <span className="text-slate-500">NIK:</span> {sensitiveModal.data.nik || '-'}
            </p>
            <p>
              <span className="text-slate-500">Alamat:</span> {sensitiveModal.data.address || '-'}
            </p>
            {sensitiveModal.data.economicCondition && (
              <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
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

      {/* Admin Decision & Sharia Cash Source Modal */}
      <Modal
        open={decisionModal.open}
        title={`Verifikasi & Sumber Kas Syariah (${decisionModal.app?.applicationCode || ''})`}
        onClose={() => setDecisionModal((prev) => ({ ...prev, open: false }))}
      >
        {decisionModal.app && (
          <form onSubmit={handleSubmitDecision} className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1">
              <p className="font-bold text-slate-900">{decisionModal.app.assistanceProgram}</p>
              <p className="text-slate-600">
                Pemohon: <strong>{decisionModal.app.mustahikDisplay}</strong> · Asnaf:{' '}
                <strong className="text-[#044E32]">{asnafLabel(decisionModal.app.asnafCategory)}</strong>
              </p>
              <p className="text-slate-600">
                Nominal Diajukan:{' '}
                <strong className="tabular-nums text-slate-900">
                  {formatIDR(decisionModal.app.requestedAmount)}
                </strong>
              </p>
            </div>

            {/* Keputusan */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Keputusan Amil</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDecisionModal((p) => ({ ...p, decision: 'approve_disburse' }))}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold transition ${
                    decisionModal.decision === 'approve_disburse'
                      ? 'border-[#044E32] bg-emerald-50 text-[#044E32] shadow-sm'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" /> Setujui & Salurkan
                </button>
                <button
                  type="button"
                  onClick={() => setDecisionModal((p) => ({ ...p, decision: 'reject' }))}
                  className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold transition ${
                    decisionModal.decision === 'reject'
                      ? 'border-rose-400 bg-rose-50 text-rose-700 shadow-sm'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <XCircle className="h-4 w-4" /> Tolak Pengajuan
                </button>
              </div>
            </div>

            {decisionModal.decision === 'approve_disburse' && (
              <>
                {/* Pemilihan Sumber Dana Kas Syariah + Sisa Saldo Real-Time */}
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Pilih Sumber Dana Kas Syariah (Saldo Real-Time)
                  </label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {FUNDING_SOURCES.map((src) => {
                      const active = decisionModal.fundingSource === src.value;
                      const avail = Number(fundBalances?.[src.value]?.available ?? 0);
                      const lacksForAmount = avail <= 0 || parsedApprovedAmount > avail;
                      return (
                        <button
                          key={src.value}
                          type="button"
                          onClick={() => setDecisionModal((p) => ({ ...p, fundingSource: src.value }))}
                          className={`rounded-xl border p-3 text-left transition ${
                            active
                              ? lacksForAmount
                                ? 'border-rose-400 bg-rose-50/70 ring-1 ring-rose-300'
                                : 'border-[#044E32] bg-emerald-50/80 ring-1 ring-[#044E32]/30'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-slate-900">{src.label}</p>
                            {avail <= 0 && (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                                Kosong
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500">{src.hint}</p>
                          <p
                            className={`mt-1.5 text-xs font-bold tabular-nums ${
                              lacksForAmount ? 'text-rose-600' : 'text-[#044E32]'
                            }`}
                          >
                            Saldo Tersedia: {formatIDR(avail)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Validasi Kecukupan Saldo Kas */}
                {isInsufficientBalance && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-800">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div>
                      <p className="font-bold">
                        Saldo kas tidak mencukupi untuk nominal penyaluran ini
                      </p>
                      <p className="mt-0.5 leading-relaxed">
                        Saldo tersedia pada{' '}
                        <strong>{FUNDING_SOURCE_LABEL[decisionModal.fundingSource]}</strong> saat ini{' '}
                        <strong className="tabular-nums">{formatIDR(selectedSourceAvailable)}</strong>,
                        sedangkan nominal yang diajukan{' '}
                        <strong className="tabular-nums">{formatIDR(parsedApprovedAmount)}</strong>.
                        Pilih sumber kas lain yang mencukupi atau sesuaikan nominal penyaluran.
                      </p>
                    </div>
                  </div>
                )}

                {/* Peringatan Kepatuhan Syariah Otomatis */}
                {showShariaZakatWarning && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div>
                      <p className="font-bold">Peringatan Kepatuhan Syariah (Dana Zakat)</p>
                      <p className="mt-0.5 leading-relaxed">
                        Dana Zakat wajib disalurkan khusus untuk <strong>8 Golongan Asnaf</strong>{' '}
                        (QS. At-Taubah: 60). Untuk kategori non-asnaf atau sarana umum, disarankan
                        memilih <strong>Dana Infak</strong>, <strong>Dana Sedekah</strong>, atau{' '}
                        <strong>Wakaf Produktif</strong>.
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Nominal yang Diajukan (Rp)
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate-500">
                        Rp
                      </span>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={decisionModal.approvedAmountDisplay}
                        onChange={(e) =>
                          setDecisionModal((p) => ({
                            ...p,
                            approvedAmountDisplay: formatThousandID(e.target.value),
                          }))
                        }
                        placeholder="1.500.000"
                        className="input-amanah pl-12 font-semibold tabular-nums text-slate-900"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Metode Penyaluran
                    </label>
                    <select
                      value={decisionModal.disbursementMethod}
                      onChange={(e) =>
                        setDecisionModal((p) => ({ ...p, disbursementMethod: e.target.value }))
                      }
                      className="input-amanah"
                    >
                      <option value="Transfer Rekening Syariah">Transfer Rekening Syariah</option>
                      <option value="Penyerahan Tunai Langsung">Penyerahan Tunai Langsung</option>
                      <option value="Dompet Digital Mustahik">Dompet Digital Mustahik</option>
                      <option value="Penyaluran Barang / Logistik">Penyaluran Barang / Logistik</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Catatan Amil (Ditampilkan pada Riwayat Pengajuan Mustahik)
              </label>
              <textarea
                rows={2}
                value={decisionModal.reviewNotes}
                onChange={(e) => setDecisionModal((p) => ({ ...p, reviewNotes: e.target.value }))}
                placeholder={
                  decisionModal.decision === 'approve_disburse'
                    ? 'Contoh: Layak dibantu sesuai verifikasi asnaf, dana disalurkan via transfer.'
                    : 'Tuliskan alasan penolakan secara sopan dan jelas.'
                }
                className="input-amanah"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDecisionModal((p) => ({ ...p, open: false }))}
                className="btn-outline text-xs"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={decisionModal.processing || isInsufficientBalance}
                className={
                  decisionModal.decision === 'reject'
                    ? 'inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60'
                    : 'btn-emerald text-xs'
                }
              >
                <Send className="h-3.5 w-3.5" />
                {decisionModal.processing
                  ? 'Memproses...'
                  : decisionModal.decision === 'approve_disburse'
                  ? 'Konfirmasi Setujui & Salurkan'
                  : 'Konfirmasi Tolak Pengajuan'}
              </button>
            </div>
          </form>
        )}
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
