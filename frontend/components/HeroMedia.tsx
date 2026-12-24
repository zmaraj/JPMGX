"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { getVideo } from "@/lib/assets";

/**
 * The homepage hero, directive sections 5 and 6.
 *
 * When licensed engineering footage has been cleared in the asset registry this
 * plays it full-bleed behind stationary headline and calls to action: muted,
 * inline on mobile, looping, with a poster still, a visible pause control, and a
 * static fallback if the browser refuses autoplay. Reduced-motion visitors get the
 * poster and no playback.
 *
 * No footage has been cleared yet, and section 6 forbids both AI-generated footage
 * and empty media placeholders. Until real footage is supplied the hero renders a
 * composed editorial treatment instead — a deep navy field carrying the headline,
 * which is section 10's sanctioned "simpler editorial layout" rather than a hole in
 * the page. Dropping a cleared entry into the registry switches it over with no
 * layout change.
 */
export function HeroMedia({
  videoId = "hero",
  children,
  overlayLabel,
}: {
  videoId?: string;
  /** Headline and calls to action. Stationary while the background moves. */
  children: ReactNode;
  /** Short caption for the footage, shown bottom-left when video is playing. */
  overlayLabel?: string;
}) {
  const video = getVideo(videoId);
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Reduced motion: leave it paused on the poster. Autoplay refused by policy:
    // also leave it paused on the poster. In both cases `playing` stays false, the
    // control reads "Play", and no extra state is needed.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    el.play()
      .then(() => setPlaying(true))
      .catch(() => {
        /* poster stands in; the visitor can start it with the control */
      });
  }, [video]);

  function toggle() {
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

  return (
    <section className="relative isolate flex min-h-[32rem] items-end overflow-hidden bg-navy lg:min-h-[min(82vh,46rem)]">
      {video ? (
        <>
          {/* Fixed aspect wrapper, so the media cannot shift layout as it loads. */}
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
          {/* Overlay for text readability over moving footage. */}
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-navy/90 via-navy/65 to-navy/40" aria-hidden />
        </>
      ) : (
        <EditorialField />
      )}

      <div className="relative w-full pb-14 pt-24 lg:pb-20 lg:pt-32">{children}</div>

      {video && (
        <div className="absolute bottom-4 right-4 z-10 flex items-center gap-3">
          {overlayLabel && (
            <span className="hidden text-[11px] text-white/70 sm:inline">{overlayLabel}</span>
          )}
          <button
            type="button"
            onClick={toggle}
            aria-pressed={playing}
            aria-label={playing ? "Pause background video" : "Play background video"}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/40 bg-navy/50 text-white transition-colors hover:bg-navy/80"
          >
            {playing ? (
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

      {video && !playing && (
        <span className="sr-only">
          Background video is paused. Use the play control to start it.
        </span>
      )}
    </section>
  );
}

/**
 * The static editorial treatment used while no licensed footage exists: a navy
 * field with a faint engineering rule grid and a steel-blue horizon. Deliberately
 * architectural rather than decorative, and it carries no claim to be a photograph.
 */
function EditorialField() {
  return (
    <div className="absolute inset-0 -z-10 bg-navy" aria-hidden>
      <svg className="h-full w-full" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1200 700">
        <defs>
          <linearGradient id="agx-hero-wash" x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0%" stopColor="#8097BC" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#10243A" stopOpacity="0" />
          </linearGradient>
          <pattern id="agx-hero-grid" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M60 0H0v60" fill="none" stroke="#D5DEEC" strokeOpacity="0.09" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="1200" height="700" fill="url(#agx-hero-grid)" />
        <rect width="1200" height="700" fill="url(#agx-hero-wash)" />
        {/* A measured horizon and section marks, in the language of a drawing sheet. */}
        <path d="M0 512h1200" stroke="#8097BC" strokeOpacity="0.4" strokeWidth="1.5" />
        <path d="M0 560h1200" stroke="#8097BC" strokeOpacity="0.16" strokeWidth="1" />
        {[180, 420, 660, 900, 1140].map((x) => (
          <path key={x} d={`M${x} 496v32`} stroke="#8097BC" strokeOpacity="0.45" strokeWidth="1.5" />
        ))}
      </svg>
    </div>
  );
}
