import React from 'react';

export const LOGO_SRC = '/logo_AmanahZIS.png';

const SIZE_MAP = {
  sm: { box: 'h-9 w-9', pad: 'p-1', text: 'text-base', sub: 'text-[10px]' },
  md: { box: 'h-11 w-11', pad: 'p-1.5', text: 'text-lg', sub: 'text-[11px]' },
  lg: { box: 'h-14 w-14', pad: 'p-1.5', text: 'text-xl', sub: 'text-xs' },
  xl: { box: 'h-20 w-20', pad: 'p-2', text: 'text-2xl', sub: 'text-sm' },
};

/**
 * Logo resmi AmanahZIS.
 * - Selalu dibungkus wadah putih membulat agar latar putih logo menyatu rapi,
 *   baik di atas latar terang maupun latar hijau/gelap.
 * - `tone="light"` dipakai saat teks berada di atas latar gelap/hijau.
 */
export default function Logo({
  size = 'md',
  withText = true,
  tone = 'dark',
  subtitle = 'Platform ZISWAF Berbasis Privasi',
  className = '',
}) {
  const s = SIZE_MAP[size] || SIZE_MAP.md;
  const titleColor = tone === 'light' ? 'text-white' : 'text-slate-900';
  const accentColor = tone === 'light' ? 'text-[#FDE68A]' : 'text-[#088F5A]';
  const subColor = tone === 'light' ? 'text-emerald-100/90' : 'text-[#8A6508]';

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div
        className={`${s.box} ${s.pad} shrink-0 rounded-xl bg-white shadow-sm ring-1 ring-emerald-900/10`}
      >
        <img
          src={LOGO_SRC}
          alt="Logo AmanahZIS"
          className="h-full w-full object-contain"
          draggable="false"
        />
      </div>
      {withText && (
        <div className="min-w-0 leading-tight">
          <span className={`block font-extrabold tracking-tight ${s.text} ${titleColor}`}>
            Amanah<span className={accentColor}>ZIS</span>
          </span>
          {subtitle && (
            <span className={`block truncate font-medium ${s.sub} ${subColor}`}>{subtitle}</span>
          )}
        </div>
      )}
    </div>
  );
}
