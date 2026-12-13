import React, { useEffect, useRef, useState } from 'react';

/**
 * Hook berbasis IntersectionObserver untuk mendeteksi saat elemen masuk ke viewport.
 * - Mendukung prefers-reduced-motion.
 * - Default `once: true` agar animasi dipicu sekali saat pengguna men-scroll mencapainya.
 */
export function useInView({
  threshold = 0.15,
  rootMargin = '0px 0px -40px 0px',
  once = true,
} = {}) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return undefined;
    }

    const node = ref.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setInView(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setInView(false);
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold, rootMargin, once]);

  return [ref, inView];
}

const DIRECTION_CLASSES = {
  up: {
    hidden: 'translate-y-12 opacity-0',
    visible: 'translate-y-0 opacity-100',
  },
  'right-to-left': {
    hidden: 'translate-x-16 opacity-0',
    visible: 'translate-x-0 opacity-100',
  },
  'left-to-right': {
    hidden: '-translate-x-16 opacity-0',
    visible: 'translate-x-0 opacity-100',
  },
};

/**
 * Pembungkus animasi masuk bertahap (staggered reveal) saat di-scroll.
 * direction: 'up' (bawah->atas) | 'right-to-left' (kanan->kiri) | 'left-to-right' (kiri->kanan)
 */
export default function ScrollReveal({
  children,
  visible,
  direction = 'up',
  delayMs = 0,
  className = '',
}) {
  const [internalRef, internalInView] = useInView();
  const isControlled = typeof visible === 'boolean';
  const shown = isControlled ? visible : internalInView;
  const dir = DIRECTION_CLASSES[direction] || DIRECTION_CLASSES.up;

  return (
    <div
      ref={isControlled ? undefined : internalRef}
      style={{ transitionDelay: shown ? `${delayMs}ms` : '0ms' }}
      className={`transform transition-all duration-700 ease-out will-change-transform ${
        shown ? dir.visible : dir.hidden
      } ${className}`}
    >
      {children}
    </div>
  );
}
