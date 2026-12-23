"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

/**
 * Fades its children up into place the first time they are scrolled into view.
 * The starting and ending states live in globals.css under `[data-reveal]`, so a
 * visitor with JavaScript turned off simply sees the finished state.
 */
export function Reveal({
  children,
  as: Tag = "div",
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  as?: ElementType;
  /** Stagger in milliseconds, for revealing a row of cards one after another. */
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-reveal", "in");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag ref={ref} data-reveal="" style={{ animationDelay: `${delay}ms` }} className={className}>
      {children}
    </Tag>
  );
}
