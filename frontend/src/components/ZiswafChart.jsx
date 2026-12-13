import React from 'react';
import { formatIDR } from '../utils/format';
import AnimatedNumber from './AnimatedNumber';

const MAX_BAR_PX = 104;
const MIN_NONZERO_PX = 14;
const ZERO_BASELINE_PX = 4;

function calcBarHeightPx(value, localMax) {
  const num = Number(value || 0);
  if (num <= 0 || localMax <= 0) return ZERO_BASELINE_PX;
  const scaled = Math.round((num / localMax) * MAX_BAR_PX);
  return Math.max(MIN_NONZERO_PX, Math.min(MAX_BAR_PX, scaled));
}

export default function ZiswafChart({ series = [] }) {
  return (
    <div className="card-amanah card-hover p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Statistik Penghimpunan & Penyaluran ZISWAF
          </h3>
          <p className="text-xs text-slate-500">
            Data agregat teranonimkan per kategori dana (tanpa mengekspos identitas individu).
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-3 w-3 rounded-sm bg-[#044E32]" />
            Terkumpul
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-3 w-3 rounded-sm bg-[#D4A017]" />
            Tersalurkan
          </span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {series.map((item) => {
          const collected = Number(item.collected || 0);
          const distributed = Number(item.distributed || 0);
          // Skala proporsional antara Terkumpul vs Tersalurkan di tiap kategori
          // Aman saat Tersalurkan = Rp 0 maupun saat Tersalurkan > Terkumpul (dana lintas periode)
          const localMax = Math.max(collected, distributed, 1);
          const collectedPx = calcBarHeightPx(collected, localMax);
          const distributedPx = calcBarHeightPx(distributed, localMax);

          const ratioPct =
            collected > 0
              ? Math.round((distributed / collected) * 100)
              : distributed > 0
              ? 100
              : 0;

          return (
            <div
              key={item.type}
              className="flex flex-col justify-between rounded-xl border border-emerald-900/5 bg-[#F3F7F5]/80 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#088F5A]/30 hover:bg-white hover:shadow-md"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-800">{item.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    distributed > collected && collected > 0
                      ? 'bg-[#D4A017]/20 text-[#8A6508]'
                      : 'bg-emerald-50 text-[#044E32]'
                  }`}
                  title="Rasio penyaluran terhadap penghimpunan periode berjalan"
                >
                  {distributed > collected && collected > 0
                    ? `Salur ${ratioPct}% (Lintas Periode)`
                    : `Salur ${ratioPct}%`}
                </span>
              </div>

              {/* Area Visualisasi Bar Perbandingan dengan tinggi eksplisit */}
              <div className="relative mt-4 flex h-36 min-h-[144px] items-end justify-center gap-7 border-b border-slate-200 px-3 pb-2 pt-5">
                {/* Garis bantu horizontal */}
                <div className="pointer-events-none absolute inset-x-3 top-6 border-t border-dashed border-slate-200/80" />
                <div className="pointer-events-none absolute inset-x-3 top-1/2 border-t border-dashed border-slate-200/70" />

                {/* Batang Terkumpul */}
                <div className="relative z-10 flex h-full flex-col items-center justify-end">
                  <span className="mb-1 text-[10px] font-semibold text-[#044E32]">
                    {collected > 0 ? `${Math.round((collected / localMax) * 100)}%` : 'Rp 0'}
                  </span>
                  <div
                    className={`w-10 rounded-t-lg transition-all duration-500 ${
                      collected > 0 ? 'bg-gradient-to-t from-[#044E32] to-[#088F5A] shadow-sm' : 'bg-slate-300/70'
                    }`}
                    style={{ height: `${collectedPx}px` }}
                    title={`Terkumpul: ${formatIDR(collected)}`}
                  />
                </div>

                {/* Batang Tersalurkan */}
                <div className="relative z-10 flex h-full flex-col items-center justify-end">
                  <span className="mb-1 text-[10px] font-semibold text-[#8A6508]">
                    {distributed > 0 ? `${Math.round((distributed / localMax) * 100)}%` : 'Rp 0'}
                  </span>
                  <div
                    className={`w-10 rounded-t-lg transition-all duration-500 ${
                      distributed > 0 ? 'bg-gradient-to-t from-[#B8860B] to-[#EAB308] shadow-sm' : 'bg-amber-200/80'
                    }`}
                    style={{ height: `${distributedPx}px` }}
                    title={`Tersalurkan: ${formatIDR(distributed)}`}
                  />
                </div>
              </div>

              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2 text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#044E32]" />
                    Terkumpul
                  </span>
                  <span className="font-semibold text-slate-900">
                    <AnimatedNumber value={collected} />
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#D4A017]" />
                    Tersalurkan
                  </span>
                  <span className="font-semibold text-[#8A6508]">
                    <AnimatedNumber value={distributed} />
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
