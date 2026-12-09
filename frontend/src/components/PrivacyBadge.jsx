import React from 'react';
import { Lock } from 'lucide-react';

export default function PrivacyBadge({ label = 'AES-256-GCM Protected', tone = 'emerald' }) {
  const styles =
    tone === 'gold'
      ? 'bg-[#D4AF37]/15 text-[#92700C] border-[#D4AF37]/40'
      : 'bg-emerald-50 text-[#047857] border-emerald-200';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles}`}
    >
      <Lock className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}
