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

/**
 * Pembungkus animasi masuk bertahap (staggered reveal) saat di-scroll.
 * Dipisahkan dari kartu bagian dalam agar efek hover tidak terpengaruh transitionDelay.
 */
export default function ScrollReveal({
  children,
  visible,
  delayMs = 0,
  className = '',
}) {
  const [internalRef, internalInView] = useInView();
  const isControlled = typeof visible === 'boolean';
  const shown = isControlled ? visible : internalInView;

  return (
    <div
      ref={isControlled ? undefined : internalRef}
      style={{ transitionDelay: shown ? `${delayMs}ms` : '0ms' }}
      className={`transform transition-all duration-700 ease-out will-change-transform ${
        shown ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}
