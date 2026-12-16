import React, { useEffect, useRef, useState } from 'react';
import {
  Wallet,
  Download,
  CheckCircle2,
  XCircle,
  Printer,
  Lock,
  Layers,
  Plus,
  ChevronDown,
  ChevronUp,
  Calculator,
  EyeOff,
  X,
  Sparkles,
} from 'lucide-react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import SuccessModal from '../components/SuccessModal';
import Logo from '../components/Logo';
import ZakatCalculator from '../components/ZakatCalculator';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  formatIDR,
  formatDateTime,
  formatThousandID,
  parseDigitsToNumber,
  groupCategoriesByType,
  STATUS_STYLES, statusLabel, requestTypeLabel
} from '../utils/format';

const QUICK_NOMINALS = [50000, 100000, 250000, 500000, 1000000];

export default function TransactionsPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);

  // Filter daftar transaksi
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Form Muzakki
  const [categoryId, setCategoryId] = useState('');
  const [amountDisplay, setAmountDisplay] = useState('500.000');
  const [paymentMethod, setPaymentMethod] = useState('Transfer Bank Syariah');
  const [notes, setNotes] = useState('');
  const [isAnonymousPublic, setIsAnonymousPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Kalkulator Zakat (Muzakki) + Floating Toast & Highlight Form
  const [showCalculator, setShowCalculator] = useState(false);
  const [fromCalculator, setFromCalculator] = useState(null);
  const [calcHighlight, setCalcHighlight] = useState(false);
  const [toast, setToast] = useState({ open: false, title: '', detail: '' });
  const paymentFormRef = useRef(null);
  const toastTimerRef = useRef(null);
  const highlightTimerRef = useRef(null);

  // Admin Program Management
  const [showProgramManager, setShowProgramManager] = useState(false);
  const [newProgType, setNewProgType] = useState('zakat');
  const [newProgCode, setNewProgCode] = useState('');
  const [newProgName, setNewProgName] = useState('');
  const [newProgDesc, setNewProgDesc] = useState('');
  const [savingProg, setSavingProg] = useState(false);

  const [receiptModal, setReceiptModal] = useState({ open: false, data: null });
  // Default mati demi privasi: hanya tampilkan alias Muzakki #MZ-xxxx pada bukti
  const [showFullNameOnReceipt, setShowFullNameOnReceipt] = useState(false);
  const [successModal, setSuccessModal] = useState({
    open: false,
    title: '',
    message: '',
    reference: null,
    details: [],
    primaryAction: null,
  });
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  async function loadData() {
    try {
      const qs = new URLSearchParams();
      if (typeFilter) qs.set('type', typeFilter);
      if (categoryFilter) qs.set('categoryId', categoryFilter);
      if (statusFilter) qs.set('status', statusFilter);

      const requests = [
        api.get('/transactions/categories'),
        api.get(`/transactions${qs.toString() ? `?${qs.toString()}` : ''}`),
      ];
      if (user?.role === 'admin') {
        requests.push(api.get('/transactions/categories/all'));
      }

      const [catRes, txRes, allCatRes] = await Promise.all(requests);
      setCategories(catRes.categories);
      if (allCatRes) {
        setAllCategories(allCatRes.categories);
      }
      if (!categoryId && catRes.categories.length > 0) {
        setCategoryId(String(catRes.categories[0].id));
      }
      setTransactions(txRes.transactions);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadData();
  }, [typeFilter, categoryFilter, statusFilter]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  function handleNominalInputChange(e) {
    const formatted = formatThousandID(e.target.value);
    setAmountDisplay(formatted);
    setFromCalculator(null);
  }

  function handleQuickSelectNominal(val) {
    setAmountDisplay(formatThousandID(val));
    setFromCalculator(null);
  }

  async function handleCreateTransaction(e) {
    e.preventDefault();
    setError('');
    setFeedback('');

    const numericAmount = parseDigitsToNumber(amountDisplay);
    if (!Number.isInteger(numericAmount) || numericAmount < 10000) {
      setError('Nominal minimal transaksi adalah Rp 10.000.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/transactions', {
        categoryId: Number(categoryId),
        amount: numericAmount, // Dikirim ke backend sebagai integer/number murni tanpa titik
        paymentMethod,
        notes,
        isAnonymousPublic,
      });
      setFeedback(res.message);
      setNotes('');
      setFromCalculator(null);
      const createdTx = res.transaction;
      setSuccessModal({
        open: true,
        title: 'Pembayaran ZISWAF Berhasil Dikirim',
        message:
          'Terima kasih atas amanah Anda. Transaksi telah dicatat secara terenkripsi dan sedang menunggu verifikasi admin.',
        reference: { label: 'Nomor Bukti Transaksi', value: createdTx?.receiptNumber },
        details: [
          { label: 'Program ZISWAF', value: createdTx?.categoryName || selectedCategoryObj?.name || '-' },
          { label: 'Nominal', value: formatIDR(numericAmount), highlight: true },
          { label: 'Metode Pembayaran', value: paymentMethod },
          { label: 'Status', value: statusLabel(createdTx?.paymentStatus || 'pending') },
        ],
        primaryAction: createdTx?.id
          ? {
            label: 'Lihat Bukti Bayar',
            onClick: () => {
              setSuccessModal((prev) => ({ ...prev, open: false }));
              handleViewReceipt(createdTx.id);
            },
          }
          : null,
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddProgram(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSavingProg(true);
    try {
      const res = await api.post('/transactions/categories', {
        ziswafType: newProgType,
        code: newProgCode,
        name: newProgName,
        description: newProgDesc,
      });
      setFeedback(res.message);
      setNewProgCode('');
      setNewProgName('');
      setNewProgDesc('');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingProg(false);
    }
  }

  async function handleToggleProgramActive(cat) {
    setError('');
    setFeedback('');
    try {
      const res = await api.patch(`/transactions/categories/${cat.id}`, {
        isActive: !cat.is_active,
      });
      setFeedback(res.message);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUpdateStatus(tx, status) {
    setError('');
    try {
      const res = await api.patch(`/transactions/${tx.id}/status`, { status });
      setFeedback(res.message);
      setSuccessModal({
        open: true,
        title: status === 'verified' ? 'Pembayaran Berhasil Diverifikasi' : 'Status Transaksi Diperbarui',
        message:
          status === 'verified'
            ? 'Dana ZISWAF telah diverifikasi dan masuk ke perhitungan agregat dasbor.'
            : 'Status pembayaran telah diperbarui dan tercatat di Log Audit sistem.',
        reference: { label: 'Nomor Bukti', value: tx.receiptNumber },
        details: [
          { label: 'Muzakki', value: tx.donorDisplay },
          { label: 'Program', value: tx.categoryName },
          { label: 'Nominal', value: formatIDR(tx.amount), highlight: true },
          { label: 'Status Baru', value: statusLabel(status) },
        ],
        primaryAction: null,
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  function handleApplyCalculatedZakat({ amount, targetCategoryCode, label }) {
    setAmountDisplay(formatThousandID(amount));
    const matchedCat = categories.find((c) => c.code === targetCategoryCode);
    if (matchedCat) {
      setCategoryId(String(matchedCat.id));
    }
    setFeedback('');
    setShowCalculator(false);
    setFromCalculator({ amount, label });

    // Aktifkan sorotan (highlight) pada kolom Kategori & Nominal selama 2,6 detik
    setCalcHighlight(true);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => setCalcHighlight(false), 2600);

    // Tampilkan Floating Toast di pojok kanan atas (otomatis hilang setelah 4,5 detik)
    setToast({
      open: true,
      title: 'Hasil Kalkulator Zakat Diterapkan',
      detail: `${formatIDR(amount)} · ${label} siap dikirimkan.`,
    });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, open: false }));
    }, 4500);

    // Arahkan layar halus ke formulir pembayaran
    requestAnimationFrame(() => {
      paymentFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  async function handleViewReceipt(txId) {
    setError('');
    try {
      const res = await api.get(`/transactions/${txId}/receipt`);
      setShowFullNameOnReceipt(false);
      setReceiptModal({ open: true, data: res.receipt });
    } catch (err) {
      setError(err.message);
    }
  }

  function downloadReceiptFile(receipt, includeFullName) {
    const donorLabel = includeFullName
      ? `${receipt.muzakkiName} (${receipt.muzakkiAlias})`
      : `${receipt.muzakkiAlias} [Identitas Disamarkan]`;

    const content = [
      '====================================================',
      '        BUKTI PEMBAYARAN ZISWAF - AMANAHPAY         ',
      '====================================================',
      `No. Bukti      : ${receipt.receiptNumber}`,
      `Muzakki        : ${donorLabel}`,
      `Kategori       : ${receipt.categoryName} [${receipt.ziswafType.toUpperCase()}]`,
      `Nominal        : ${formatIDR(receipt.amount)}`,
      `Metode Bayar   : ${receipt.paymentMethod}`,
      `Status         : ${statusLabel(receipt.paymentStatus)}`,
      `Waktu Bayar    : ${formatDateTime(receipt.createdAt)}`,
      `Waktu Verif    : ${receipt.verifiedAt ? formatDateTime(receipt.verifiedAt) : 'Menunggu Verifikasi'}`,
      receipt.notes ? `Catatan        : ${receipt.notes}` : '',
      '----------------------------------------------------',
      'Prinsip Digital Amanah: Identitas Anda dilindungi',
      'dan tidak dipublikasikan kepada pihak tidak berhak.',
      '====================================================',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Bukti-${receipt.receiptNumber}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  }

  const groupedActiveCategories = groupCategoriesByType(categories);
  const selectedCategoryObj = categories.find((c) => String(c.id) === String(categoryId));
  const currentNumericAmount = parseDigitsToNumber(amountDisplay);

  const filterableCategories = typeFilter
    ? (user?.role === 'admin' && allCategories.length > 0 ? allCategories : categories).filter(
      (c) => c.ziswaf_type === typeFilter
    )
    : user?.role === 'admin' && allCategories.length > 0
      ? allCategories
      : categories;
  const groupedFilterCategories = groupCategoriesByType(filterableCategories);

  return (
    <Layout
      title="Manajemen Transaksi ZISWAF"
      subtitle={
        user?.role === 'muzakki'
          ? 'Tunaikan zakat, infak, sedekah, wakaf serta unduh bukti pembayaran pribadi'
          : 'Kelola program ZISWAF dan verifikasi pembayaran dengan anonimitas identitas muzakki'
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

      {/* Muzakki Form + Kalkulator Zakat */}
      {user?.role === 'muzakki' && (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-emerald-900/10 bg-white p-1 shadow-sm">
              <button
                type="button"
                onClick={() => setShowCalculator(false)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${!showCalculator
                    ? 'bg-[#044E32] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#044E32]'
                  }`}
              >
                <Wallet className="h-3.5 w-3.5" /> Form Pembayaran
              </button>
              <button
                type="button"
                onClick={() => setShowCalculator(true)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${showCalculator
                    ? 'bg-[#044E32] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#044E32]'
                  }`}
              >
                <Calculator className="h-3.5 w-3.5" /> Kalkulator Zakat
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Bingung menghitung nisab 2,5%? Gunakan{' '}
              <button
                type="button"
                onClick={() => setShowCalculator((prev) => !prev)}
                className="font-bold text-[#044E32] underline decoration-[#088F5A]/50 underline-offset-2 transition hover:text-[#088F5A]"
              >
                Kalkulator Zakat
              </button>
              .
            </p>
          </div>

          {showCalculator && <ZakatCalculator onApply={handleApplyCalculatedZakat} />}

          <div
            ref={paymentFormRef}
            className={`card-amanah mb-8 p-6 transition-all duration-300 ${calcHighlight ? 'ring-2 ring-[#088F5A]/50 shadow-md' : ''
              }`}
          >
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <Wallet className="h-5 w-5 text-[#044E32]" />
                <h2 className="text-base font-bold text-slate-900">
                  Tunaikan Zakat, Infak, Sedekah atau Wakaf
                </h2>
                {fromCalculator && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#044E32]">
                    Terisi dari Kalkulator Zakat
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowCalculator((prev) => !prev)}
                className="btn-outline py-1.5 px-3 text-xs"
              >
                <Calculator className="h-3.5 w-3.5 text-[#044E32]" />
                {showCalculator ? 'Tutup Kalkulator' : 'Hitung Zakat'}
              </button>
            </div>

            <form onSubmit={handleCreateTransaction} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2 lg:col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Kategori & Program ZISWAF
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value);
                      setFromCalculator(null);
                    }}
                    className={`input-amanah transition-all duration-300 ${calcHighlight ? 'border-[#088F5A] bg-emerald-50/70 ring-2 ring-[#088F5A]/40' : ''
                      }`}
                  >
                    {groupedActiveCategories.map((group) => (
                      <optgroup key={group.type} label={group.label}>
                        {group.items.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {selectedCategoryObj && (
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                      {selectedCategoryObj.description}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2 lg:col-span-1">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="block text-xs font-semibold text-slate-700">
                      Nominal (Rp)
                    </label>
                    {fromCalculator && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-[#044E32]">
                        <CheckCircle2 className="h-3 w-3" /> Dari Kalkulator
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate-500">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={amountDisplay}
                      onChange={handleNominalInputChange}
                      placeholder="500.000"
                      className={`input-amanah pl-12 font-semibold tabular-nums text-slate-900 transition-all duration-300 ${calcHighlight
                          ? 'border-[#088F5A] bg-emerald-50/70 ring-2 ring-[#088F5A]/40'
                          : ''
                        }`}
                    />
                  </div>

                  {/* Quick-Select Nominal Buttons */}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {QUICK_NOMINALS.map((nom) => {
                      const isSelected = currentNumericAmount === nom;
                      return (
                        <button
                          key={nom}
                          type="button"
                          onClick={() => handleQuickSelectNominal(nom)}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${isSelected
                              ? 'border-[#044E32] bg-[#044E32] text-white shadow-sm'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#044E32]/50 hover:bg-emerald-50/60'
                            }`}
                        >
                          Rp {formatThousandID(nom)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Metode Pembayaran
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="input-amanah"
                  >
                    <option value="Transfer Bank Syariah">Transfer Bank Syariah</option>
                    <option value="Virtual Account BSI">Virtual Account BSI</option>
                    <option value="QRIS Syariah">QRIS Syariah</option>
                    <option value="Dompet Digital">Dompet Digital</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Niat / Catatan (Terenkripsi)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Doa / catatan pribadi"
                    className="input-amanah"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <input
                    id="anonCheck"
                    type="checkbox"
                    checked={isAnonymousPublic}
                    onChange={(e) => setIsAnonymousPublic(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#044E32]"
                  />
                  <label htmlFor="anonCheck" className="text-xs text-slate-600">
                    Anonimkan identitas saya pada statistik dan pelaporan eksternal (direkomendasikan).
                  </label>
                </div>

                <button type="submit" disabled={submitting} className="btn-emerald sm:w-auto">
                  <Lock className="h-4 w-4" />
                  {submitting ? 'Memproses...' : 'Kirim Pembayaran'}
                </button>
              </div>
            </form>
          </div>
        </>
      )}

      {/* Admin Program & Category Management */}
      {user?.role === 'admin' && (
        <div className="card-amanah mb-6 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Layers className="h-5 w-5 text-[#044E32]" />
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Manajemen Program & Kategori ZISWAF ({allCategories.length} Program)
                </h2>
                <p className="text-xs text-slate-500">
                  Kelola daftar program Zakat, Infak, Sedekah, dan Wakaf yang tersedia bagi Muzakki & Mustahik.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowProgramManager((prev) => !prev)}
              className="btn-outline py-1.5 px-3 text-xs"
            >
              {showProgramManager ? (
                <>
                  Tutup Panel <ChevronUp className="h-4 w-4" />
                </>
              ) : (
                <>
                  Kelola Program <ChevronDown className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

          {showProgramManager && (
            <div className="mt-5 space-y-5 border-t border-slate-100 pt-5">
              <form
                onSubmit={handleAddProgram}
                className="grid grid-cols-1 gap-3 rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 sm:grid-cols-2 lg:grid-cols-5"
              >
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Tipe Dana
                  </label>
                  <select
                    value={newProgType}
                    onChange={(e) => setNewProgType(e.target.value)}
                    className="input-amanah py-2 text-xs"
                  >
                    <option value="zakat">Zakat</option>
                    <option value="infak">Infak</option>
                    <option value="sedekah">Sedekah</option>
                    <option value="wakaf">Wakaf</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Kode (Opsional)
                  </label>
                  <input
                    type="text"
                    value={newProgCode}
                    onChange={(e) => setNewProgCode(e.target.value)}
                    placeholder="Mis. WKF-MASJID2"
                    className="input-amanah py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Nama Program *
                  </label>
                  <input
                    type="text"
                    required
                    value={newProgName}
                    onChange={(e) => setNewProgName(e.target.value)}
                    placeholder="Nama program ZISWAF"
                    className="input-amanah py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Deskripsi Singkat *
                  </label>
                  <input
                    type="text"
                    required
                    value={newProgDesc}
                    onChange={(e) => setNewProgDesc(e.target.value)}
                    placeholder="Penjelasan penyaluran program"
                    className="input-amanah py-2 text-xs"
                  />
                </div>
                <div className="flex items-end">
                  <button type="submit" disabled={savingProg} className="btn-emerald w-full py-2 text-xs">
                    <Plus className="h-3.5 w-3.5" />
                    {savingProg ? 'Menyimpan...' : 'Tambah Program'}
                  </button>
                </div>
              </form>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                {groupCategoriesByType(allCategories).map((group) => (
                  <div key={group.type} className="rounded-xl border border-slate-200 p-3.5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#044E32]">
                        {group.label}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {group.items.length} program
                      </span>
                    </div>
                    <ul className="mt-2.5 space-y-2 text-xs">
                      {group.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-slate-800 leading-snug">{item.name}</p>
                            <p className="text-[10px] font-mono text-slate-400">{item.code}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleProgramActive(item)}
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${item.is_active
                                ? 'border-emerald-200 bg-emerald-50 text-[#044E32]'
                                : 'border-slate-200 bg-slate-200/70 text-slate-600'
                              }`}
                          >
                            {item.is_active ? 'Aktif' : 'Nonaktif'}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Transactions List */}
      <div className="card-amanah p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            {user?.role === 'muzakki'
              ? 'Riwayat Transaksi Pribadi'
              : 'Daftar Seluruh Transaksi ZISWAF'}
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCategoryFilter('');
              }}
              className="input-amanah w-auto py-1.5 text-xs"
            >
              <option value="">Semua Tipe</option>
              <option value="zakat">Zakat</option>
              <option value="infak">Infak</option>
              <option value="sedekah">Sedekah</option>
              <option value="wakaf">Wakaf</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input-amanah w-auto max-w-[230px] py-1.5 text-xs"
            >
              <option value="">Semua Program / Kategori</option>
              {groupedFilterCategories.map((group) => (
                <optgroup key={group.type} label={group.label}>
                  {group.items.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-amanah w-auto py-1.5 text-xs"
            >
              <option value="">Semua Status</option>
              <option value="pending">Menunggu Verifikasi</option>
              <option value="verified">Terverifikasi</option>
              <option value="rejected">Ditolak</option>
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4">No. Bukti</th>
                <th className="py-2.5 pr-4">Muzakki</th>
                <th className="py-2.5 pr-4">Kategori</th>
                <th className="py-2.5 pr-4">Nominal</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Tanggal</th>
                <th className="py-2.5">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-xs text-slate-500">
                    Tidak ada transaksi yang sesuai dengan filter saat ini.
                  </td>
                </tr>
              )}
              {transactions.map((tx) => (
                <tr key={tx.id}>
                  <td className="py-3 pr-4 font-bold text-slate-900">{tx.receiptNumber}</td>
                  <td className="py-3 pr-4 text-xs text-slate-600">{tx.donorDisplay}</td>
                  <td className="py-3 pr-4">
                    <span className="font-medium text-slate-800">{tx.categoryName}</span>
                    <span className="block text-[11px] uppercase text-slate-400">
                      {tx.ziswafType} · {tx.paymentMethod}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-bold text-[#044E32]">{formatIDR(tx.amount)}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[tx.paymentStatus] || ''
                        }`}
                    >
                      {statusLabel(tx.paymentStatus)}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-500 whitespace-nowrap">
                    <span className="block text-slate-700">{formatDateTime(tx.createdAt)}</span>
                    {tx.verifiedAt && (
                      <span className="block text-[11px] text-[#044E32]">
                        Verif: {formatDateTime(tx.verifiedAt)}
                      </span>
                    )}
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleViewReceipt(tx.id)}
                        className="btn-outline py-1 px-2.5 text-xs"
                      >
                        <Download className="h-3.5 w-3.5" /> Bukti
                      </button>
                      {user?.role === 'admin' && tx.paymentStatus === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(tx, 'verified')}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#044E32] px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-[#088F5A]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verifikasi
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(tx, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Tolak
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Receipt Modal */}
      <Modal
        open={receiptModal.open}
        title="Bukti Pembayaran ZISWAF Resmi"
        onClose={() => setReceiptModal({ open: false, data: null })}
      >
        {receiptModal.data && (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3 border-b border-emerald-200 pb-3">
                <div className="flex items-center gap-2.5">
                  <Logo size="sm" withText={false} />
                  <div>
                    <span className="block font-bold text-[#044E32]">{receiptModal.data.issuedBy}</span>
                    <span className="block text-[11px] text-slate-500">Bukti Resmi Digital Amanah</span>
                  </div>
                </div>
                <span className="font-mono text-xs sm:text-sm font-bold text-slate-900">
                  {receiptModal.data.receiptNumber}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-600">Muzakki</span>
                <span className="text-right font-semibold text-slate-900">
                  {showFullNameOnReceipt ? (
                    <>
                      {receiptModal.data.muzakkiName}{' '}
                      <span className="text-slate-500">({receiptModal.data.muzakkiAlias})</span>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1.5">
                      <span>{receiptModal.data.muzakkiAlias}</span>
                      <span className="rounded-full border border-emerald-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#044E32]">
                        Disamarkan
                      </span>
                    </span>
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Kategori</span>
                <span className="font-semibold text-slate-900">{receiptModal.data.categoryName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Nominal</span>
                <span className="text-base font-bold text-[#044E32]">
                  {formatIDR(receiptModal.data.amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Metode & Status</span>
                <span className="font-semibold text-slate-900">
                  {receiptModal.data.paymentMethod} ({statusLabel(receiptModal.data.paymentStatus)})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Waktu Pembayaran</span>
                <span className="font-semibold text-slate-900">
                  {formatDateTime(receiptModal.data.createdAt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Waktu Verifikasi</span>
                <span className="font-semibold text-[#044E32]">
                  {receiptModal.data.verifiedAt
                    ? formatDateTime(receiptModal.data.verifiedAt)
                    : 'Menunggu Verifikasi'}
                </span>
              </div>
              {receiptModal.data.notes && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Catatan Pribadi</span>
                  <span className="text-slate-800">{receiptModal.data.notes}</span>
                </div>
              )}
            </div>

            {/* Toggle Anonimitas Identitas pada Bukti Pembayaran (default mati) */}
            <div className="no-print flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <EyeOff className="h-4 w-4 shrink-0 text-[#044E32]" />
                <div>
                  <p className="text-xs font-bold text-slate-800">Tampilkan Nama Lengkap pada Bukti</p>
                  <p className="text-[11px] text-slate-500">
                    Nonaktif secara bawaan untuk menjaga privasi (hanya menampilkan alias {receiptModal.data.muzakkiAlias}).
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={showFullNameOnReceipt}
                onClick={() => setShowFullNameOnReceipt((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${showFullNameOnReceipt ? 'bg-[#044E32]' : 'bg-slate-300'
                  }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${showFullNameOnReceipt ? 'translate-x-5' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>

            <div className="no-print flex justify-end gap-2">
              <button type="button" onClick={() => window.print()} className="btn-outline text-xs">
                <Printer className="h-4 w-4" /> Cetak
              </button>
              <button
                type="button"
                onClick={() => downloadReceiptFile(receiptModal.data, showFullNameOnReceipt)}
                className="btn-emerald text-xs"
              >
                <Download className="h-4 w-4" /> Unduh Bukti (.txt)
              </button>
            </div>
          </div>
        )}
      </Modal>

      <SuccessModal
        open={successModal.open}
        onClose={() => setSuccessModal((prev) => ({ ...prev, open: false }))}
        title={successModal.title}
        message={successModal.message}
        reference={successModal.reference}
        details={successModal.details}
        primaryAction={successModal.primaryAction}
      />

      {/* Floating Toast Non-Blocking untuk Feedback Kalkulator Zakat */}
      {toast.open && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 top-5 z-50 w-[calc(100%-2.5rem)] max-w-sm overflow-hidden rounded-2xl border border-[#088F5A]/30 bg-white shadow-2xl animate-modal-pop"
        >
          <div className="flex items-start gap-3 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#044E32] ring-1 ring-emerald-200">
              <CheckCircle2 className="h-5 w-5 text-[#088F5A]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900">{toast.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{toast.detail}</p>
            </div>
            <button
              type="button"
              onClick={() => setToast((prev) => ({ ...prev, open: false }))}
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="h-1 w-full bg-gradient-to-r from-[#044E32] via-[#088F5A] to-[#D4A017]" />
        </div>
      )}
    </Layout>
  );
}
