import React, { useState } from 'react';
import { Calculator, CheckCircle2, Info, ArrowDownRight } from 'lucide-react';
import { formatIDR, formatThousandID, parseDigitsToNumber } from '../utils/format';

export default function ZakatCalculator({ onApply }) {
  const [tab, setTab] = useState('penghasilan'); // 'penghasilan' | 'maal'
  const [goldPriceDisplay, setGoldPriceDisplay] = useState('1.500.000');

  // Zakat Penghasilan (per bulan)
  const [monthlySalary, setMonthlySalary] = useState('10.000.000');
  const [otherIncome, setOtherIncome] = useState('2.000.000');
  const [monthlyExpense, setMonthlyExpense] = useState('0');

  // Zakat Maal (Tabungan, Emas, Aset)
  const [savings, setSavings] = useState('100.000.000');
  const [goldSilverValue, setGoldSilverValue] = useState('50.000.000');
  const [otherAssets, setOtherAssets] = useState('0');
  const [dueDebts, setDueDebts] = useState('0');

  const goldPrice = parseDigitsToNumber(goldPriceDisplay) || 1500000;
  const nisabYearly = goldPrice * 85;
  const nisabMonthly = Math.round(nisabYearly / 12);

  // Kalkulasi Zakat Penghasilan (2,5%)
  const grossMonthly = parseDigitsToNumber(monthlySalary) + parseDigitsToNumber(otherIncome);
  const netMonthly = Math.max(0, grossMonthly - parseDigitsToNumber(monthlyExpense));
  const incomeMeetsNisab = netMonthly >= nisabMonthly;
  const incomeZakat = Math.round(netMonthly * 0.025);

  // Kalkulasi Zakat Maal (2,5%)
  const grossWealth =
    parseDigitsToNumber(savings) +
    parseDigitsToNumber(goldSilverValue) +
    parseDigitsToNumber(otherAssets);
  const netWealth = Math.max(0, grossWealth - parseDigitsToNumber(dueDebts));
  const maalMeetsNisab = netWealth >= nisabYearly;
  const maalZakat = Math.round(netWealth * 0.025);

  const activeZakat = tab === 'penghasilan' ? incomeZakat : maalZakat;
  const activeMeetsNisab = tab === 'penghasilan' ? incomeMeetsNisab : maalMeetsNisab;
  const activeTargetCode = tab === 'penghasilan' ? 'ZKT-PENGHASILAN' : 'ZKT-MAAL';
  const activeLabel =
    tab === 'penghasilan' ? 'Zakat Penghasilan (Profesi)' : 'Zakat Maal (Harta & Tabungan)';

  function handleApplyClick() {
    if (activeZakat < 10000) return;
    onApply?.({
      amount: activeZakat,
      targetCategoryCode: activeTargetCode,
      label: activeLabel,
    });
  }

  return (
    <div className="mb-6 rounded-2xl border border-[#088F5A]/25 bg-gradient-to-br from-emerald-50/80 via-white to-[#F3F7F5] p-5 sm:p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-900/10 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#044E32] text-[#FDE68A] shadow-sm">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Kalkulator Zakat Interaktif</h3>
            <p className="text-xs text-slate-500">
              Hitung kewajiban zakat 2,5% otomatis berdasarkan standar Nisab 85 gram emas.
            </p>
          </div>
        </div>

        {/* Tab Switch */}
        <div className="inline-flex rounded-xl border border-emerald-900/10 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setTab('penghasilan')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              tab === 'penghasilan'
                ? 'bg-[#044E32] text-white shadow-sm'
                : 'text-slate-600 hover:text-[#044E32]'
            }`}
          >
            Zakat Penghasilan (2,5%)
          </button>
          <button
            type="button"
            onClick={() => setTab('maal')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              tab === 'maal'
                ? 'bg-[#044E32] text-white shadow-sm'
                : 'text-slate-600 hover:text-[#044E32]'
            }`}
          >
            Zakat Maal / Emas (2,5%)
          </button>
        </div>
      </div>

      {/* Referensi Harga Emas & Nisab */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {tab === 'penghasilan' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Gaji / Penghasilan per Bulan (Rp)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={monthlySalary}
                    onChange={(e) => setMonthlySalary(formatThousandID(e.target.value))}
                    placeholder="10.000.000"
                    className="input-amanah pl-12 font-semibold tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Pendapatan Lain / Bonus (Rp)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={otherIncome}
                    onChange={(e) => setOtherIncome(formatThousandID(e.target.value))}
                    placeholder="0"
                    className="input-amanah pl-12 font-semibold tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Pengeluaran Pokok / Cicilan (Opsional)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={monthlyExpense}
                    onChange={(e) => setMonthlyExpense(formatThousandID(e.target.value))}
                    placeholder="0"
                    className="input-amanah pl-12 font-semibold tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Acuan Harga Emas / Gram (Rp)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={goldPriceDisplay}
                    onChange={(e) => setGoldPriceDisplay(formatThousandID(e.target.value))}
                    placeholder="1.500.000"
                    className="input-amanah pl-12 font-semibold tabular-nums"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tabungan / Deposito / Kas (Rp)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={savings}
                    onChange={(e) => setSavings(formatThousandID(e.target.value))}
                    placeholder="100.000.000"
                    className="input-amanah pl-12 font-semibold tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nilai Emas & Perak (Rp)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={goldSilverValue}
                    onChange={(e) => setGoldSilverValue(formatThousandID(e.target.value))}
                    placeholder="50.000.000"
                    className="input-amanah pl-12 font-semibold tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Aset Investasi / Piutang Lancar (Rp)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={otherAssets}
                    onChange={(e) => setOtherAssets(formatThousandID(e.target.value))}
                    placeholder="0"
                    className="input-amanah pl-12 font-semibold tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Utang Jatuh Tempo (Rp)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={dueDebts}
                    onChange={(e) => setDueDebts(formatThousandID(e.target.value))}
                    placeholder="0"
                    className="input-amanah pl-12 font-semibold tabular-nums"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Acuan Harga Emas / Gram (Rp) — Nisab 85 gram
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-bold text-slate-500">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={goldPriceDisplay}
                    onChange={(e) => setGoldPriceDisplay(formatThousandID(e.target.value))}
                    placeholder="1.500.000"
                    className="input-amanah pl-12 font-semibold tabular-nums"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Panel Hasil Perhitungan */}
        <div className="flex flex-col justify-between rounded-2xl border border-emerald-900/15 bg-white p-5 shadow-sm lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Hasil Perhitungan
              </span>
              {activeMeetsNisab ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#044E32]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Wajib Zakat
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-[#8A6508]">
                  <Info className="h-3.5 w-3.5" /> Belum Mencapai Nisab
                </span>
              )}
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>{tab === 'penghasilan' ? 'Penghasilan Bersih / Bln' : 'Total Harta Bersih'}</span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {formatIDR(tab === 'penghasilan' ? netMonthly : netWealth)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  Batas Nisab ({tab === 'penghasilan' ? '85g Emas / 12 Bln' : '85g Emas / Tahun'})
                </span>
                <span className="font-semibold tabular-nums text-slate-900">
                  {formatIDR(tab === 'penghasilan' ? nisabMonthly : nisabYearly)}
                </span>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#044E32]">
                Estimasi {activeLabel} (2,5%)
              </p>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#044E32]">
                {formatIDR(activeZakat)}
              </p>
              {!activeMeetsNisab && (
                <p className="mt-1 text-[11px] text-[#8A6508]">
                  Harta/penghasilan belum mencapai nisab. Anda tetap dapat menunaikannya sebagai
                  Infak atau Sedekah.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleApplyClick}
            disabled={activeZakat < 10000}
            className="btn-emerald mt-4 w-full text-xs"
          >
            <ArrowDownRight className="h-4 w-4" />
            Gunakan Nominal Ini ke Form Pembayaran
          </button>
        </div>
      </div>
    </div>
  );
}
