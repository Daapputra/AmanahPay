import React from 'react';
import { formatIDR } from '../utils/format';

export default function ZiswafChart({ series = [] }) {
  const maxVal = Math.max(
    1,
    ...series.flatMap((item) => [Number(item.collected || 0), Number(item.distributed || 0)])
  );

  return (
    <div className="card-amanah p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Statistik Penghimpunan & Penyaluran ZISWAF</h3>
          <p className="text-xs text-slate-500">
            Data agregat teranonimkan per kategori dana (tanpa mengekspos identitas individu).
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-3 w-3 rounded-sm bg-[#047857]" />
            Terkumpul
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-3 w-3 rounded-sm bg-[#D4AF37]" />
            Tersalurkan
          </span>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {series.map((item) => {
          const collectedPct = Math.round((Number(item.collected || 0) / maxVal) * 100);
          const distributedPct = Math.round((Number(item.distributed || 0) / maxVal) * 100);

          return (
            <div key={item.type} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-800">{item.label}</span>
                <span className="text-[11px] font-semibold uppercase text-[#047857]">Agregat</span>
              </div>

              <div className="mt-4 flex h-36 items-end justify-center gap-4 border-b border-slate-200 pb-2">
                <div className="flex flex-col items-center gap-1">
                  <div
                    className="w-9 rounded-t-lg bg-[#047857] transition-all duration-500"
                    style={{ height: `${Math.max(collectedPct, item.collected > 0 ? 12 : 4)}%` }}
                    title={`Terkumpul: ${formatIDR(item.collected)}`}
                  />
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div
                    className="w-9 rounded-t-lg bg-[#D4AF37] transition-all duration-500"
                    style={{ height: `${Math.max(distributedPct, item.distributed > 0 ? 12 : 4)}%` }}
                    title={`Tersalurkan: ${formatIDR(item.distributed)}`}
                  />
                </div>
              </div>

              <div className="mt-3 space-y-1 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Terkumpul</span>
                  <span className="font-semibold text-slate-900">{formatIDR(item.collected)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tersalurkan</span>
                  <span className="font-semibold text-[#92700C]">{formatIDR(item.distributed)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
