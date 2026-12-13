import React from 'react';
import AnimatedNumber from './AnimatedNumber';

/**
 * Kartu KPI.
 * Struktur: [Judul .......... Ikon] lalu angka nominal penuh satu baris, lalu keterangan.
 * - value bertipe number  -> dianimasikan (count-up) sesuai `format`.
 * - value bertipe string  -> ditampilkan apa adanya (mis. status verifikasi).
 */
export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'emerald',
  format = 'currency',
}) {
  const iconColors =
    accent === 'gold'
      ? 'bg-[#D4A017]/15 text-[#8A6508] ring-[#D4A017]/30'
      : accent === 'slate'
      ? 'bg-slate-100 text-slate-700 ring-slate-200'
      : 'bg-emerald-50 text-[#044E32] ring-emerald-200/70';

  const isNumeric = typeof value === 'number' && Number.isFinite(value);

  return (
    <div className="card-amanah card-hover overflow-hidden p-5">
      {/* Header: judul di kiri, ikon di kanan */}
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </p>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${iconColors}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      {/* Angka nominal penuh satu baris (tidak patah ke bawah) */}
      <p className="w-full whitespace-nowrap text-xl font-bold tabular-nums text-slate-900 xl:text-2xl">
        {isNumeric ? <AnimatedNumber value={value} format={format} /> : value}
      </p>

      {subtitle && <p className="mt-1 truncate text-xs text-slate-500">{subtitle}</p>}
    </div>
  );
}
