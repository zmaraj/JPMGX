"use client";

import { useEffect, useRef } from "react";

/**
 * Counts up to `to` the first time it is scrolled into view. The finished value is
 * what renders on the server, so the number is correct before (and without) JavaScript.
 * Writes straight to the DOM node rather than through state, to keep the animation
 * off React's render path.
 */
export function Counter({
  to,
  decimals = 0,
  suffix = "",
  duration = 1100,
}: {
  to: number;
  decimals?: number;
  suffix?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const format = (v: number) => v.toFixed(decimals) + suffix;
    el.textContent = format(0);

    let frame = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          const started = performance.now();
          const step = (now: number) => {
            const t = Math.min(1, (now - started) / duration);
            el.textContent = format(to * (1 - Math.pow(1 - t, 3)));
            if (t < 1) frame = requestAnimationFrame(step);
          };
          frame = requestAnimationFrame(step);
        }
      },
      { threshold: 0.3 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [to, decimals, suffix, duration]);

  return (
    <span ref={ref} className="num">
      {to.toFixed(decimals)}
      {suffix}
    </span>
  );
}
