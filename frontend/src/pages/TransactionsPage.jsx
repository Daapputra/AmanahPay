import React, { useEffect, useState } from 'react';
import { Wallet, Download, CheckCircle2, XCircle, Printer, Lock } from 'lucide-react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatIDR, formatDateTime, STATUS_STYLES } from '../utils/format';

export default function TransactionsPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Form Muzakki
  const [categoryId, setCategoryId] = useState('');
  const [amount, setAmount] = useState('500000');
  const [paymentMethod, setPaymentMethod] = useState('Transfer Bank Syariah');
  const [notes, setNotes] = useState('');
  const [isAnonymousPublic, setIsAnonymousPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [receiptModal, setReceiptModal] = useState({ open: false, data: null });
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  async function loadData() {
    try {
      const qs = new URLSearchParams();
      if (typeFilter) qs.set('type', typeFilter);
      if (statusFilter) qs.set('status', statusFilter);

      const [catRes, txRes] = await Promise.all([
        api.get('/transactions/categories'),
        api.get(`/transactions${qs.toString() ? `?${qs.toString()}` : ''}`),
      ]);
      setCategories(catRes.categories);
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
  }, [typeFilter, statusFilter]);

  async function handleCreateTransaction(e) {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSubmitting(true);
    try {
      const res = await api.post('/transactions', {
        categoryId: Number(categoryId),
        amount: Number(amount),
        paymentMethod,
        notes,
        isAnonymousPublic,
      });
      setFeedback(res.message);
      setNotes('');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateStatus(txId, status) {
    setError('');
    try {
      const res = await api.patch(`/transactions/${txId}/status`, { status });
      setFeedback(res.message);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleViewReceipt(txId) {
    setError('');
    try {
      const res = await api.get(`/transactions/${txId}/receipt`);
      setReceiptModal({ open: true, data: res.receipt });
    } catch (err) {
      setError(err.message);
    }
  }

  function downloadReceiptFile(receipt) {
    const content = [
      '====================================================',
      '        BUKTI PEMBAYARAN ZISWAF - AMANAHZIS         ',
      '====================================================',
      `No. Bukti      : ${receipt.receiptNumber}`,
      `Nama Muzakki   : ${receipt.muzakkiName} (${receipt.muzakkiAlias})`,
      `Kategori       : ${receipt.categoryName} [${receipt.ziswafType.toUpperCase()}]`,
      `Nominal        : ${formatIDR(receipt.amount)}`,
      `Metode Bayar   : ${receipt.paymentMethod}`,
      `Status         : ${receipt.paymentStatus.toUpperCase()}`,
      `Tanggal        : ${formatDateTime(receipt.createdAt)}`,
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

  return (
    <Layout
      title="Manajemen Transaksi ZISWAF"
      subtitle={
        user?.role === 'muzakki'
          ? 'Tunaikan zakat, infak, sedekah, wakaf serta unduh bukti pembayaran pribadi'
          : 'Kelola verifikasi pembayaran ZISWAF dengan anonimitas identitas muzakki'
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

      {/* Muzakki Form */}
      {user?.role === 'muzakki' && (
        <div className="card-amanah mb-8 p-6">
          <div className="flex items-center gap-2.5">
            <Wallet className="h-5 w-5 text-[#047857]" />
            <h2 className="text-base font-bold text-slate-900">Tunaikan Zakat, Infak, Sedekah atau Wakaf</h2>
          </div>

          <form onSubmit={handleCreateTransaction} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Kategori ZISWAF</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="input-amanah"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.ziswaf_type.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nominal (Rp)</label>
              <input
                type="number"
                min={10000}
                step={1000}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="input-amanah"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Metode Pembayaran</label>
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

            <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-2">
              <input
                id="anonCheck"
                type="checkbox"
                checked={isAnonymousPublic}
                onChange={(e) => setIsAnonymousPublic(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#047857]"
              />
              <label htmlFor="anonCheck" className="text-xs text-slate-600">
                Anonimkan identitas saya pada statistik dan pelaporan eksternal (direkomendasikan).
              </label>
            </div>

            <div className="flex justify-end">
              <button type="submit" disabled={submitting} className="btn-emerald w-full">
                <Lock className="h-4 w-4" />
                {submitting ? 'Memproses...' : 'Kirim Pembayaran'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transactions List */}
      <div className="card-amanah p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            {user?.role === 'muzakki' ? 'Riwayat Transaksi Pribadi' : 'Daftar Seluruh Transaksi ZISWAF'}
          </h2>
          <div className="flex flex-wrap gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="input-amanah w-auto py-1.5 text-xs"
            >
              <option value="">Semua Tipe</option>
              <option value="zakat">Zakat</option>
              <option value="infak">Infak</option>
              <option value="sedekah">Sedekah</option>
              <option value="wakaf">Wakaf</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-amanah w-auto py-1.5 text-xs"
            >
              <option value="">Semua Status</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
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
              {transactions.map((tx) => (
                <tr key={tx.id}>
                  <td className="py-3 pr-4 font-bold text-slate-900">{tx.receiptNumber}</td>
                  <td className="py-3 pr-4 text-xs text-slate-600">{tx.donorDisplay}</td>
                  <td className="py-3 pr-4">
                    <span className="font-medium text-slate-800">{tx.categoryName}</span>
                    <span className="block text-[11px] uppercase text-slate-400">{tx.paymentMethod}</span>
                  </td>
                  <td className="py-3 pr-4 font-bold text-[#047857]">{formatIDR(tx.amount)}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        STATUS_STYLES[tx.paymentStatus] || ''
                      }`}
                    >
                      {tx.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-500">{formatDateTime(tx.createdAt)}</td>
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
                            onClick={() => handleUpdateStatus(tx.id, 'verified')}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#047857] px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verifikasi
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(tx.id, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700"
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
              <div className="flex justify-between border-b border-emerald-200 pb-2">
                <span className="font-bold text-[#047857]">{receiptModal.data.issuedBy}</span>
                <span className="font-mono font-bold text-slate-900">{receiptModal.data.receiptNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Muzakki</span>
                <span className="font-semibold text-slate-900">
                  {receiptModal.data.muzakkiName} ({receiptModal.data.muzakkiAlias})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Kategori</span>
                <span className="font-semibold text-slate-900">{receiptModal.data.categoryName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Nominal</span>
                <span className="text-base font-bold text-[#047857]">{formatIDR(receiptModal.data.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Metode & Status</span>
                <span className="font-semibold text-slate-900">
                  {receiptModal.data.paymentMethod} ({receiptModal.data.paymentStatus})
                </span>
              </div>
              {receiptModal.data.notes && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Catatan Pribadi</span>
                  <span className="text-slate-800">{receiptModal.data.notes}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-outline text-xs"
              >
                <Printer className="h-4 w-4" /> Cetak
              </button>
              <button
                type="button"
                onClick={() => downloadReceiptFile(receiptModal.data)}
                className="btn-emerald text-xs"
              >
                <Download className="h-4 w-4" /> Unduh Bukti (.txt)
              </button>
            </div>
          </div>
        )}
      </Modal>
    </Layout>
  );
}
