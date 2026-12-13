import React from 'react';
import { Lock } from 'lucide-react';

export default function PrivacyBadge({ label = 'Dilindungi AES-256-GCM', tone = 'emerald' }) {
  const styles =
    tone === 'gold'
      ? 'bg-[#D4A017]/15 text-[#8A6508] border-[#D4A017]/40'
      : 'bg-emerald-50 text-[#044E32] border-emerald-200';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles}`}
    >
      <Lock className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}
