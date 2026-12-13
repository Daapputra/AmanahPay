import React from 'react';

export default function StatCard({ title, value, subtitle, icon: Icon, accent = 'emerald' }) {
  const iconColors =
    accent === 'gold'
      ? 'bg-[#D4AF37]/15 text-[#9B7A14]'
      : accent === 'slate'
      ? 'bg-slate-100 text-slate-700'
      : 'bg-emerald-50 text-[#047857]';

  return (
    <div className="card-amanah overflow-hidden p-4 sm:p-5 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p
            className="mt-2 break-words text-lg xl:text-xl font-bold leading-snug text-slate-900"
            title={String(value)}
          >
            {value}
          </p>
          {subtitle && <p className="mt-1 truncate text-xs text-slate-500">{subtitle}</p>}
        </div>
        {Icon && (
          <div
            className={`w-10 h-10 shrink-0 flex items-center justify-center rounded-xl ${iconColors}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
