import React, { useEffect } from 'react';
import { X, Copy } from 'lucide-react';

/**
 * Modal konfirmasi berhasil dengan ikon centang animasi berwarna emerald.
 *
 * props:
 * - open, onClose
 * - title, message
 * - details: [{ label, value, highlight? }]
 * - reference: { label, value } (nomor bukti / kode referensi)
 * - primaryAction: { label, onClick } (opsional)
 */
export default function SuccessModal({
  open,
  onClose,
  title = 'Berhasil!',
  message = '',
  details = [],
  reference = null,
  primaryAction = null,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  function copyReference() {
    if (reference?.value && navigator.clipboard) {
      navigator.clipboard.writeText(String(reference.value)).catch(() => {});
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-emerald-900/10 bg-white shadow-2xl animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-[#044E32] via-[#088F5A] to-[#D4A017]" />

        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-5 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          aria-label="Tutup"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="px-6 pb-6 pt-8 text-center">
          {/* Ikon centang animasi */}
          <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
            <span className="success-check-ring absolute inset-0 rounded-full bg-[#088F5A]/25" />
            <svg className="relative h-20 w-20" viewBox="0 0 52 52" aria-hidden="true">
              <circle cx="26" cy="26" r="25" fill="#ECFDF5" />
              <circle
                className="success-check-circle"
                cx="26"
                cy="26"
                r="25"
                fill="none"
                stroke="#088F5A"
                strokeWidth="2.5"
              />
              <path
                className="success-check-mark"
                fill="none"
                stroke="#044E32"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M14.5 27.5l7.5 7.5 15.5-16"
              />
            </svg>
          </div>

          <h3 className="mt-5 text-xl font-extrabold text-slate-900">{title}</h3>
          {message && <p className="mt-2 text-sm leading-relaxed text-slate-600">{message}</p>}

          {reference?.value && (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-dashed border-[#088F5A]/40 bg-emerald-50/60 px-4 py-3 text-left">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#088F5A]">
                  {reference.label || 'Nomor Referensi'}
                </p>
                <p className="truncate font-mono text-base font-bold text-[#044E32]">
                  {reference.value}
                </p>
              </div>
              <button
                type="button"
                onClick={copyReference}
                className="shrink-0 rounded-lg border border-emerald-200 bg-white p-2 text-[#044E32] transition hover:bg-emerald-50"
                title="Salin nomor referensi"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
          )}

          {details.length > 0 && (
            <dl className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 text-left text-sm">
              {details.map((d) => (
                <div key={d.label} className="flex items-start justify-between gap-4 px-4 py-2.5">
                  <dt className="shrink-0 text-slate-500">{d.label}</dt>
                  <dd
                    className={`text-right font-semibold tabular-nums ${
                      d.highlight ? 'text-[#044E32]' : 'text-slate-900'
                    }`}
                  >
                    {d.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
            <button type="button" onClick={onClose} className="btn-outline sm:min-w-[120px]">
              Tutup
            </button>
            {primaryAction && (
              <button
                type="button"
                onClick={() => {
                  primaryAction.onClick?.();
                }}
                className="btn-emerald sm:min-w-[160px]"
              >
                {primaryAction.label}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
