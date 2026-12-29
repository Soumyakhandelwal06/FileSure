import { useEffect, useRef, useState } from 'react';

/**
 * Smoothly count up a numeric KPI once when it enters the viewport.
 * Respects prefers-reduced-motion and never re-animates on unrelated re-renders.
 */
export function useCountUp(target, { duration = 850 } = {}) {
  const safeTarget = Number.isFinite(target) ? target : 0;
  const [value, setValue] = useState(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return safeTarget;
    }
    return 0;
  });
  const [started, setStarted] = useState(false);
  const ref = useRef(null);
  const completedRef = useRef(false);

  useEffect(() => {
    if (completedRef.current) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setValue(safeTarget);
      completedRef.current = true;
      return undefined;
    }

    const node = ref.current;
    if (!node) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      setStarted(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [safeTarget]);

  useEffect(() => {
    if (!started || completedRef.current) return undefined;
    completedRef.current = true;

    const startTime = performance.now();
    let frameId;

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(eased * safeTarget));
      if (t < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setValue(safeTarget);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [started, safeTarget, duration]);

  return { ref, value };
}
