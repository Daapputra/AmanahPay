import React, { useEffect, useRef, useState } from 'react';
import { formatIDR } from '../utils/format';
import { useInView } from './ScrollReveal';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Hook animasi angka bergerak (count-up) yang halus.
 * Ketika `active` bernilai false, angka bertahan di 0 dan baru mulai menghitung
 * saat `active` berubah menjadi true (mis. ketika masuk ke viewport via IntersectionObserver).
 */
export function useCountUp(target, duration = 1800, active = true) {
  const safeTarget = Number.isFinite(Number(target)) ? Number(target) : 0;
  const [value, setValue] = useState(0);
  const fromRef = useRef(0);
  const frameRef = useRef(null);

  useEffect(() => {
    if (!active) {
      fromRef.current = 0;
      setValue(0);
      return undefined;
    }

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
  }, [safeTarget, duration, active]);

  return value;
}

/**
 * Komponen angka animasi.
 * - `active`: kontrol eksternal kapan animasi mulai (mis. dari section IntersectionObserver).
 * - `triggerOnScroll`: jika true dan `active` tidak diberikan, otomatis pakai IntersectionObserver sendiri.
 */
export default function AnimatedNumber({
  value,
  format = 'currency',
  duration = 1800,
  active,
  triggerOnScroll = false,
  className = '',
}) {
  const [selfRef, selfInView] = useInView({ threshold: 0.2 });
  const isActive = typeof active === 'boolean' ? active : triggerOnScroll ? selfInView : true;

  const animated = useCountUp(value, duration, isActive);
  const rounded = Math.round(animated);
  const text =
    format === 'currency' ? formatIDR(rounded) : new Intl.NumberFormat('id-ID').format(rounded);

  return (
    <span ref={triggerOnScroll && typeof active !== 'boolean' ? selfRef : undefined} className={`amount-text ${className}`}>
      {text}
    </span>
  );
}
