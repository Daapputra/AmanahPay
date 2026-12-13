import React, { useEffect, useRef, useState } from 'react';
import { formatIDR } from '../utils/format';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Hook animasi angka bergerak (count-up) yang halus.
 * Dianimasikan dari nilai sebelumnya ke nilai target setiap kali target berubah.
 */
export function useCountUp(target, duration = 1200) {
  const safeTarget = Number.isFinite(Number(target)) ? Number(target) : 0;
  const [value, setValue] = useState(0);
  const fromRef = useRef(0);
  const frameRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || duration <= 0) {
      fromRef.current = safeTarget;
      setValue(safeTarget);
      return undefined;
    }

    const from = fromRef.current;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const current = from + (safeTarget - from) * easeOutCubic(progress);
      setValue(current);
      if (progress < 1) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = safeTarget;
      }
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      fromRef.current = safeTarget;
    };
  }, [safeTarget, duration]);

  return value;
}

/**
 * Komponen angka animasi.
 * format: 'currency' (Rp x.xxx.xxx) | 'number' (x.xxx)
 */
export default function AnimatedNumber({ value, format = 'currency', duration = 1200, className = '' }) {
  const animated = useCountUp(value, duration);
  const rounded = Math.round(animated);
  const text =
    format === 'currency' ? formatIDR(rounded) : new Intl.NumberFormat('id-ID').format(rounded);

  return <span className={`amount-text ${className}`}>{text}</span>;
}
