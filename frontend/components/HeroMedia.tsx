"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatedHeroBackground } from "@/components/AnimatedHeroBackground";
import { getVideo } from "@/lib/assets";

/**
 * The homepage hero, directives V2.1 sections 5 and 6, and V3.1.
 *
 * Two possible backgrounds, both with a single pause control in front of the viewer:
 *
 *   - Licensed engineering footage, once an entry is cleared in the asset registry:
 *     muted, inline on mobile, looping, with a poster still and a static fallback if
 *     the browser refuses autoplay.
 *   - Otherwise the animated mathematics background, which is the V3.1 identity and
 *     needs no video file, no external asset and no generated imagery.
 *
 * The headline and calls to action are a stationary foreground layer in both cases.
 */
export function HeroMedia({
  videoId = "hero",
  children,
  overlayLabel,
}: {
  videoId?: string;
  /** Headline and calls to action. Stationary while the background moves. */
  children: ReactNode;
  /** Short caption for the background, shown beside the pause control. */
  overlayLabel?: string;
}) {
  const video = getVideo(videoId);
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [mathPaused, setMathPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [frameMs, setFrameMs] = useState<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Reduced motion, or autoplay refused by policy: leave it on the poster. In both
    // cases `playing` stays false and the control reads "Play".
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.play()
      .then(() => setPlaying(true))
      .catch(() => {
        /* poster stands in; the visitor can start it with the control */
      });
  }, [video]);

  function toggleVideo() {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      el.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    } else {
      el.pause();
      setPlaying(false);
    }
  }

  const running = video ? playing : !mathPaused;
  const toggle = video ? toggleVideo : () => setMathPaused((p) => !p);
  const label = video ? "background video" : "background animation";

  // Development only: an actual frame-time reading, so performance can be measured
  // on a real device rather than estimated. Never shipped to production.
  const showPerf = process.env.NODE_ENV === "development";

  return (
    <section className="relative isolate flex min-h-[32rem] items-end overflow-hidden bg-navy lg:min-h-[min(82vh,46rem)]">
      {video ? (
        <>
          <video
            ref={ref}
            className="absolute inset-0 -z-10 h-full w-full object-cover"
            poster={video.poster}
            muted
            loop
            playsInline
            preload="metadata"
            aria-label={video.description}
          >
            {video.webm && <source src={video.webm} type="video/webm" />}
            <source src={video.mp4} type="video/mp4" />
          </video>
          <div
            className="absolute inset-0 -z-10 bg-gradient-to-t from-navy/90 via-navy/65 to-navy/40"
            aria-hidden
          />
        </>
      ) : (
        <AnimatedHeroBackground
          paused={mathPaused}
          onFrame={showPerf ? setFrameMs : undefined}
        />
      )}

      <div className="relative w-full pb-14 pt-24 lg:pb-20 lg:pt-32">{children}</div>

      {/* One pause control, governing whichever background is active. Hidden when the
          visitor has asked for reduced motion, since nothing is moving to pause. */}
      {!reduced && (
        <div className="absolute bottom-4 right-4 z-10 flex items-center gap-3">
          {showPerf && frameMs !== null && (
            <span className="num rounded bg-navy/70 px-2 py-1 text-[11px] text-on-navy-muted">
              {(1000 / frameMs).toFixed(0)} fps · {frameMs.toFixed(1)} ms
            </span>
          )}
          {overlayLabel && (
            <span className="hidden text-[11px] text-white/70 sm:inline">{overlayLabel}</span>
          )}
          <button
            type="button"
            onClick={toggle}
            aria-pressed={running}
            aria-label={running ? `Pause ${label}` : `Play ${label}`}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/40 bg-navy/50 text-white transition-colors hover:bg-navy/80"
          >
            {running ? (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
                <rect x="2" y="1" width="3.5" height="12" rx="1" />
                <rect x="8.5" y="1" width="3.5" height="12" rx="1" />
              </svg>
            ) : (
              <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden>
                <path d="M3 1.5l9 5.5-9 5.5z" />
              </svg>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
