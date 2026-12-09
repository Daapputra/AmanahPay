import React from 'react';

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'emerald' }) {
  const iconColors =
    accent === 'gold'
      ? 'bg-[#D4AF37]/15 text-[#9B7A14]'
      : accent === 'slate'
      ? 'bg-slate-100 text-slate-700'
      : 'bg-emerald-50 text-[#047857]';

  return (
    <div className="card-amanah p-5 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconColors}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
