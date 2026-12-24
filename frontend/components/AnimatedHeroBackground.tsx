"use client";

import { useEffect, useRef, useState } from "react";
import "katex/dist/katex.min.css";
import { CONSTANTS, EXPRESSIONS, READOUTS } from "@/lib/mathContent";

/**
 * Mathematics in motion — the animated hero background, directive V3.1.
 *
 * Five layers, as specified in section 4:
 *   1  wave surface and contour rings        canvas
 *   2  flowing equations and matrices        DOM, typeset by KaTeX
 *   3  numerical values and constants        DOM, typeset by KaTeX
 *   4  vector field and a live waveform      canvas
 *   5  headline and calls to action          supplied by the parent, above this
 *
 * Implementation notes:
 *   - Field layers are Canvas 2D, which section 6 prefers. Nothing here needs 3D.
 *   - Equations are typeset ONCE on mount and cached as HTML. During animation only
 *     `transform` and `opacity` are written, directly to the DOM nodes, so React never
 *     re-renders per frame and the browser can composite the moves on the GPU.
 *   - KaTeX is imported dynamically so it never blocks first paint. The canvas layers
 *     start immediately; equations fade in once typesetting is done. If KaTeX fails to
 *     load the field layers still run.
 *   - The whole background is inert: `pointer-events: none` and `aria-hidden`, so it
 *     cannot interfere with navigation, buttons, scrolling or form controls.
 */

const PALETTE = {
  brand: "#8097BC",
  steel: "#607BA3",
  light: "#D5DEEC",
  white: "#FFFFFF",
};

/**
 * Drift rate, expressed so the timing is legible rather than magic.
 *
 * `d.t` advances by `dt_ms * d.speed * cfg.speed * DRIFT_RATE`, and one crossing is
 * t running 0 to 1, so a crossing takes `1 / (speed * cfg.speed * DRIFT_RATE)` ms.
 *
 * At the directive's suggested 0.002 a front-layer expression crossed in about 0.3
 * seconds, which is why it still read as too fast. Measured against the actual seeded
 * speeds, this value gives roughly:
 *     nearest layer   ~32 s per crossing
 *     furthest layer  ~130 s per crossing
 * slow enough to read an equation, and still unmistakably in motion.
 */
const DRIFT_RATE = 0.00002;

/** Per-depth presentation, directive V3.2 section 2. Index matches `Expression.depth`. */
const DEPTH = [
  { opacity: 0.35, scale: 0.9, speed: 0.55, blur: 0 },
  { opacity: 0.65, scale: 1.0, speed: 0.85, blur: 0 },
  { opacity: 0.95, scale: 1.15, speed: 1.2, blur: 0 },
];

type Drifter = {
  el: HTMLElement | null;
  depth: 0 | 1 | 2;
  /** Horizontal progress, 0 to 1, wrapping. */
  t: number;
  speed: number;
  /** Vertical band, 0 to 1 of the hero height. Assigned by the lane layout. */
  y: number;
  /** Diagonal component in pixels, bounded so it cannot break the lane spacing. */
  drift: number;
  /** Measured rendered size. Seeded with an estimate until the node exists. */
  width: number;
  height: number;
};

export function AnimatedHeroBackground({
  paused = false,
  onFrame,
}: {
  paused?: boolean;
  /** Called with smoothed frame time in ms, for the development performance readout. */
  onFrame?: (ms: number) => void;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const eqLayerRef = useRef<HTMLDivElement>(null);
  const numLayerRef = useRef<HTMLDivElement>(null);

  const [equations, setEquations] = useState<string[] | null>(null);
  const [numerals, setNumerals] = useState<string[] | null>(null);
  const [reduced, setReduced] = useState(false);

  // Mutable animation state, deliberately outside React.
  const drifters = useRef<Drifter[]>([]);
  const numDrifters = useRef<Drifter[]>([]);
  const pointer = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 });
  // Mirrored into refs so the animation loop reads the latest value without being
  // torn down and restarted every time a prop changes.
  const pausedRef = useRef(paused);
  const onFrameRef = useRef(onFrame);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    onFrameRef.current = onFrame;
  }, [onFrame]);

  /* --- Typesetting, once ---------------------------------------------------- */

  useEffect(() => {
    let cancelled = false;
    const narrow = window.matchMedia("(max-width: 767px)").matches;
    // V3.1 section 7 and V3.2 section 5: fewer, larger, further apart.
    const eqCount = narrow ? 6 : 12;
    const numCount = narrow ? 3 : 7;

    import("katex")
      .then(({ default: katex }) => {
        if (cancelled) return;
        const opts = { throwOnError: false, displayMode: false, output: "html" as const };

        const picked = pickSpread(EXPRESSIONS, eqCount);
        setEquations(picked.map((e) => katex.renderToString(e.tex, opts)));
        drifters.current = picked.map((e, i) => seedDrifter(e.depth, i, picked.length));

        const consts = CONSTANTS.slice(0, Math.ceil(numCount / 2)).map(
          (c) => `${c.symbol} = ${c.value}${c.unit ? `\\;\\mathrm{${c.unit}}` : ""}`,
        );
        const reads = READOUTS.slice(0, Math.floor(numCount / 2)).map(
          (r) => `${r.label} = ${r.value.toFixed(r.decimals)}${r.unit ? `\\;\\mathrm{${r.unit}}` : ""}`,
        );
        const numTex = [...consts, ...reads];
        setNumerals(numTex.map((t) => katex.renderToString(t, opts)));
        numDrifters.current = numTex.map((_, i) =>
          seedDrifter((i % 2 === 0 ? 2 : 1) as 1 | 2, i, numTex.length),
        );
      })
      .catch(() => {
        /* Typesetting unavailable: the canvas field layers carry the hero on their own. */
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /* --- Reduced motion ------------------------------------------------------- */

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /* --- Pointer parallax, desktop only (section 8) ----------------------------- */

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    // Fine pointers only, so touch scrolling is never intercepted.
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const onMove = (e: PointerEvent) => {
      const box = host.getBoundingClientRect();
      pointer.current.tx = (e.clientX - box.left) / box.width;
      pointer.current.ty = (e.clientY - box.top) / box.height;
    };
    // Listen on the window: the host itself has pointer-events: none.
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  /* --- The animation loop ----------------------------------------------------- */

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    let hidden = document.hidden;
    let smoothed = 16.7;
    let last = performance.now();
    let lastReport = 0;
    let clock = 0;

    const narrow = () => width < 768;

    function sizeCanvas() {
      const box = host!.getBoundingClientRect();
      width = Math.max(1, Math.round(box.width));
      height = Math.max(1, Math.round(box.height));
      // Section 6 and 7: respect device pixel ratio, but cap it so a phone with a
      // 3x screen is not asked to fill nine times the pixels.
      dpr = Math.min(window.devicePixelRatio || 1, narrow() ? 1.5 : 2);
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    /**
     * V3.2 section 5: measure what KaTeX actually rendered rather than assuming a
     * fixed 260px, so a wide matrix or an integral with limits is given the room it
     * needs, and so each expression leaves the screen exactly when it has cleared it.
     *
     * Equations and numerals are then laid out as one set of vertical lanes, sized
     * in proportion to each item's measured height. Two moving items therefore never
     * occupy the same band, which is what stops the overcrowding.
     */
    function measureAndLayout() {
      const all = [...drifters.current, ...numDrifters.current];
      if (!all.length) return;

      for (const d of all) {
        if (!d.el) continue;
        const rect = d.el.getBoundingClientRect();
        // getBoundingClientRect reports the post-transform box, so divide the scale
        // back out to recover the untransformed size.
        const scale = DEPTH[d.depth].scale;
        if (rect.width) d.width = rect.width / scale;
        if (rect.height) d.height = rect.height / scale;
      }

      const gap = narrow() ? 12 : 18;
      const measured = all.reduce((sum, d) => sum + d.height + gap, 0);
      const usable = height * (narrow() ? 0.9 : 0.84);
      const squeeze = Math.min(1, usable / measured);
      let cursor = height * (narrow() ? 0.05 : 0.08);

      for (const d of all) {
        d.y = cursor / height;
        cursor += (d.height + gap) * squeeze;
      }
    }

    function resize() {
      sizeCanvas();
      measureAndLayout();
      // Reduced motion draws a single frame, so it has to be redrawn after a resize
      // or the composition is left stretched and stale (V3.2 section 8).
      if (reduced) renderStatic();
    }

    sizeCanvas();
    measureAndLayout();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // KaTeX loads its own fonts. Measuring before they arrive yields fallback
    // metrics and the lanes come out wrong, so re-measure once they are ready.
    let fontsSettled = false;
    document.fonts?.ready
      .then(() => {
        if (fontsSettled) return;
        fontsSettled = true;
        measureAndLayout();
        if (reduced) renderStatic();
      })
      .catch(() => {
        /* font loading status unavailable; the first measurement stands */
      });

    /* --- Layer 1: wave surface and contour rings --- */
    function drawSurface(t: number, px: number, py: number) {
      const rows = narrow() ? 10 : 16;
      const horizon = height * 0.3;
      const span = height * 0.72;

      for (let r = 0; r < rows; r++) {
        const f = r / (rows - 1);
        // Perspective compression: rows bunch toward the horizon.
        const y0 = horizon + span * f * f;
        const amp = 10 + 26 * f;
        const alpha = 0.05 + 0.16 * f;
        ctx!.beginPath();
        const step = narrow() ? 14 : 9;
        for (let x = -20; x <= width + 20; x += step) {
          const u = x / width;
          const y =
            y0 +
            amp * Math.sin(u * 5.2 + t * 0.45 + r * 0.42 + px * 0.5) +
            amp * 0.4 * Math.sin(u * 11 - t * 0.3 + r * 0.2) +
            py * 9 * f;
          if (x <= -20) ctx!.moveTo(x, y);
          else ctx!.lineTo(x, y);
        }
        ctx!.strokeStyle = PALETTE.brand;
        ctx!.globalAlpha = alpha;
        ctx!.lineWidth = 1;
        ctx!.stroke();
      }

      // Layered contour rings, offset to read as a topographic field.
      const cx = width * (narrow() ? 0.5 : 0.74) + px * 26;
      const cy = height * 0.42 + py * 18;
      const rings = narrow() ? 4 : 7;
      for (let i = 0; i < rings; i++) {
        const base = 48 + i * (narrow() ? 34 : 46);
        ctx!.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.09) {
          const rad =
            base +
            13 * Math.sin(a * 3 + t * 0.32 + i * 0.5) +
            7 * Math.cos(a * 5 - t * 0.21);
          const x = cx + rad * Math.cos(a);
          const y = cy + rad * 0.52 * Math.sin(a);
          if (a === 0) ctx!.moveTo(x, y);
          else ctx!.lineTo(x, y);
        }
        ctx!.closePath();
        ctx!.strokeStyle = PALETTE.light;
        ctx!.globalAlpha = 0.09 - i * 0.008;
        ctx!.lineWidth = 1;
        ctx!.stroke();
      }
    }

    /* --- Layer 4: vector field and a live waveform --- */
    function drawField(t: number, px: number, py: number) {
      const gap = narrow() ? 64 : 52;
      const len = narrow() ? 9 : 12;
      ctx!.globalAlpha = 0.2;
      ctx!.strokeStyle = PALETTE.steel;
      ctx!.lineWidth = 1;
      ctx!.beginPath();
      for (let x = gap * 0.5; x < width; x += gap) {
        for (let y = gap * 0.5; y < height; y += gap) {
          // A smooth, divergence-light field: angle from a rotating potential.
          const a =
            Math.sin(x / 190 + t * 0.26 + px) * 1.5 + Math.cos(y / 150 - t * 0.19 + py) * 1.5;
          const dx = Math.cos(a) * len;
          const dy = Math.sin(a) * len;
          ctx!.moveTo(x - dx / 2, y - dy / 2);
          ctx!.lineTo(x + dx / 2, y + dy / 2);
        }
      }
      ctx!.stroke();

      // A damped second-order step response, plotted live: the control-systems motif.
      const plotW = narrow() ? width * 0.62 : 300;
      const plotH = narrow() ? 58 : 76;
      const ox = narrow() ? width * 0.08 : width - plotW - 56;
      const oy = height - plotH - (narrow() ? 42 : 72);

      ctx!.globalAlpha = 0.16;
      ctx!.strokeStyle = PALETTE.light;
      ctx!.strokeRect(ox, oy, plotW, plotH);
      ctx!.beginPath();
      ctx!.moveTo(ox, oy + plotH * 0.38);
      ctx!.lineTo(ox + plotW, oy + plotH * 0.38);
      ctx!.globalAlpha = 0.1;
      ctx!.stroke();

      // y(t) = 1 - e^{-zeta wn t}(cos wd t + (zeta wn / wd) sin wd t), zeta = 0.3
      const zeta = 0.3;
      const wn = 7;
      const wd = wn * Math.sqrt(1 - zeta * zeta);
      const sweep = (t * 0.55) % 2.4;
      ctx!.beginPath();
      for (let i = 0; i <= 120; i++) {
        const tau = (i / 120) * 2.4;
        if (tau > sweep) break;
        const y =
          1 -
          Math.exp(-zeta * wn * tau) *
            (Math.cos(wd * tau) + ((zeta * wn) / wd) * Math.sin(wd * tau));
        const X = ox + (tau / 2.4) * plotW;
        const Y = oy + plotH * 0.38 - (y - 1) * plotH * 0.3 - plotH * 0.08;
        if (i === 0) ctx!.moveTo(X, Y);
        else ctx!.lineTo(X, Y);
      }
      ctx!.strokeStyle = PALETTE.brand;
      ctx!.globalAlpha = 0.5;
      ctx!.lineWidth = 1.6;
      ctx!.stroke();
    }

    /**
     * Weight the canvas field toward the right on desktop (V3.1 section 5), while
     * keeping the fade confined to the headline column. V3.2 section 4: the mask
     * must not wash out the mathematics on the right, so it reaches zero by 55% of
     * the width instead of 72%, and never fully clears the left either.
     */
    function applyWeighting() {
      if (narrow()) return;
      const g = ctx!.createLinearGradient(0, 0, width, 0);
      g.addColorStop(0, "rgba(0,0,0,0.85)");
      g.addColorStop(0.32, "rgba(0,0,0,0.4)");
      g.addColorStop(0.55, "rgba(0,0,0,0)");
      ctx!.globalCompositeOperation = "destination-out";
      ctx!.globalAlpha = 1;
      ctx!.fillStyle = g;
      ctx!.fillRect(0, 0, width, height);
      ctx!.globalCompositeOperation = "source-over";
    }

    function moveDrifters(list: Drifter[], dt: number, px: number, py: number) {
      for (const d of list) {
        const cfg = DEPTH[d.depth];
        if (!pausedRef.current) d.t += dt * d.speed * cfg.speed * DRIFT_RATE;
        if (d.t > 1.25) d.t -= 1.5;
        const el = d.el;
        if (!el) continue;

        // Fade in and out at the edges, so nothing pops.
        const edge = 0.14;
        let a = 1;
        if (d.t < edge) a = Math.max(0, d.t / edge);
        else if (d.t > 1 - edge) a = Math.max(0, (1 - d.t) / edge);
        if (d.t < 0 || d.t > 1) a = 0;

        const x = (1 - d.t) * (width + d.width) - d.width;
        const y = d.y * height + d.drift * (d.t - 0.5) * 2 + py * 10 * cfg.speed;

        // Keep expressions out of the headline column on desktop. They fade as they
        // approach it rather than being clipped, so they read as passing behind the
        // page rather than hitting an invisible wall. On narrow screens the headline
        // sits over the whole hero, so the scrim handles readability instead.
        let clear = 1;
        if (!narrow()) {
          const right = x + d.width;          // trailing edge of the expression
          const guard = width * 0.46;         // where the headline column ends
          const feather = width * 0.14;
          if (right < guard) clear = 0;
          else if (right < guard + feather) clear = (right - guard) / feather;
        }

        el.style.transform = `translate3d(${x + px * 22 * cfg.speed}px, ${y}px, 0) scale(${cfg.scale})`;
        el.style.opacity = String(a * cfg.opacity * clear);
      }
    }

    function render(now: number) {
      frame = requestAnimationFrame(render);
      if (hidden) return; // section 6: suspended while the tab is in the background

      const raw = Math.min(now - last, 64);
      last = now;
      smoothed += (raw - smoothed) * 0.1;

      // The development readout is reported four times a second, not sixty: a
      // setState per frame would be exactly the waste section 8 warns about.
      if (now - lastReport > 250) {
        lastReport = now;
        onFrameRef.current?.(smoothed);
      }

      if (!pausedRef.current) clock += raw / 1000;

      // Ease the pointer toward its target, for weight rather than twitch. Paused
      // means paused: the parallax holds its position too (V3.2 section 8).
      if (!pausedRef.current) {
        pointer.current.x += (pointer.current.tx - pointer.current.x) * 0.045;
        pointer.current.y += (pointer.current.ty - pointer.current.y) * 0.045;
      }
      const px = (pointer.current.x - 0.5) * 2;
      const py = (pointer.current.y - 0.5) * 2;

      ctx!.clearRect(0, 0, width, height);
      drawSurface(clock, px, py);
      drawField(clock, px, py);
      applyWeighting();
      ctx!.globalAlpha = 1;

      moveDrifters(drifters.current, raw, px, py);
      moveDrifters(numDrifters.current, raw, px, py);
    }

    /** Reduced motion: compose a single static frame and stop. */
    function renderStatic() {
      ctx!.clearRect(0, 0, width, height);
      drawSurface(2.2, 0, 0);
      drawField(2.2, 0, 0);
      applyWeighting();
      ctx!.globalAlpha = 1;
      for (const list of [drifters.current, numDrifters.current]) {
        for (const d of list) {
          const cfg = DEPTH[d.depth];
          if (!d.el) continue;
          const x = (1 - d.t) * (width + d.width) - d.width;
          d.el.style.transform = `translate3d(${x}px, ${d.y * height}px, 0) scale(${cfg.scale})`;
          d.el.style.opacity = String(cfg.opacity);
        }
      }
    }

    const onVisibility = () => {
      hidden = document.hidden;
      if (!hidden) last = performance.now(); // do not credit the hidden time to one frame
    };
    document.addEventListener("visibilitychange", onVisibility);

    if (reduced) {
      renderStatic();
    } else {
      frame = requestAnimationFrame(render);
    }

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduced, equations, numerals]);

  /* --- Markup ---------------------------------------------------------------- */

  return (
    <div
      ref={hostRef}
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-navy"
      aria-hidden
    >
      <canvas ref={canvasRef} className="absolute inset-0" />

      {/* Layer 2 — equations */}
      <div ref={eqLayerRef} className="absolute inset-0">
        {equations?.map((html, i) => (
          <div
            key={i}
            ref={(el) => {
              if (drifters.current[i]) drifters.current[i].el = el;
            }}
            className="agx-eq absolute left-0 top-0 whitespace-nowrap will-change-transform"
            style={{ opacity: 0 }}
            // Static strings produced by KaTeX from the constant list in
            // lib/mathContent.ts. No user input reaches this.
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ))}
      </div>

      {/* Layer 3 — numerical values */}
      <div ref={numLayerRef} className="absolute inset-0">
        {numerals?.map((html, i) => (
          <div
            key={i}
            ref={(el) => {
              if (numDrifters.current[i]) numDrifters.current[i].el = el;
            }}
            className="agx-eq agx-num absolute left-0 top-0 whitespace-nowrap will-change-transform"
            style={{ opacity: 0 }}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ))}
      </div>

      {/*
        Readability scrim. V3.2 section 4: this is deliberately localised to the
        headline column rather than washing the whole animation, so the expressions
        on the right stay bright white. Desktop clears completely by 62% of the
        width; mobile keeps a lighter vertical scrim, where the headline sits over
        the mathematics and there is no column to hide behind.
      */}
      <div
        className="absolute inset-0 lg:hidden"
        style={{
          background:
            "linear-gradient(to bottom, rgba(16,36,58,0.74) 0%, rgba(16,36,58,0.42) 42%, rgba(16,36,58,0.82) 100%)",
        }}
      />
      <div
        className="absolute inset-0 hidden lg:block"
        style={{
          background:
            "linear-gradient(to right, rgba(16,36,58,0.93) 0%, rgba(16,36,58,0.80) 26%, rgba(16,36,58,0.30) 46%, rgba(16,36,58,0) 62%)",
        }}
      />
    </div>
  );
}

/* --- helpers ------------------------------------------------------------------- */

/** Spread the selection across fields of mathematics rather than taking a run of one. */
function pickSpread<T extends { field: string }>(items: T[], count: number): T[] {
  const byField = new Map<string, T[]>();
  for (const item of items) {
    const list = byField.get(item.field) ?? [];
    list.push(item);
    byField.set(item.field, list);
  }
  const queues = [...byField.values()];
  const out: T[] = [];
  let i = 0;
  while (out.length < count && queues.some((q) => q.length)) {
    const q = queues[i % queues.length];
    const next = q.shift();
    if (next) out.push(next);
    i++;
  }
  return out;
}

/** Lay the drifters out so they are spread apart from the first frame. */
function seedDrifter(depth: 0 | 1 | 2, index: number, total: number): Drifter {
  const golden = 0.6180339887;
  return {
    el: null,
    depth,
    // Spread across the crossing, starting on screen or just off the right edge.
    t: ((index * golden) % 1) * 1.05 - 0.05,
    speed: 0.7 + ((index * 7919) % 60) / 100,
    y: 0.06 + ((index / Math.max(1, total - 1)) * 0.82 + ((index * golden) % 0.08)) % 0.84,
    drift: ((index % 3) - 1) * 7,
    width: 260,
    height: 34,
  };
}
