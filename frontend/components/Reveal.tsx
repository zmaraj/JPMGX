"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

/**
 * Fades its children up the first time they scroll into view.
 *
 * Directive section 13: content must remain visible if JavaScript or the animation
 * observer fails. Three guards make that true:
 *   - the CSS only hides `[data-reveal="pending"]`, and only when the visitor has
 *     not asked for reduced motion;
 *   - if IntersectionObserver is missing the element is revealed immediately;
 *   - a failsafe timer reveals anything the observer has not fired for.
 * A <noscript> rule in the layout covers the no-JavaScript case.
 */
export function Reveal({
  children,
  as: Tag = "div",
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  as?: ElementType;
  /** Stagger in milliseconds, for revealing a row of items one after another. */
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const show = () => el.setAttribute("data-reveal", "in");

    if (typeof IntersectionObserver === "undefined") {
      show();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            show();
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 },
    );
    observer.observe(el);

    // If the observer never fires for any reason, do not leave content hidden.
    const failsafe = window.setTimeout(show, 2500);

    return () => {
      observer.disconnect();
      window.clearTimeout(failsafe);
    };
  }, []);

  return (
    <Tag
      ref={ref}
      data-reveal="pending"
      style={{ animationDelay: `${delay}ms` }}
      className={className}
    >
      {children}
    </Tag>
  );
}
