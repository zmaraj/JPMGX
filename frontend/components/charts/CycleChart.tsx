"use client";

import { useId, useRef, useState } from "react";

/**
 * Electrical input over one hour for a compressor running a fixed on/off pattern,
 * with the calculated average overlaid.
 *
 * One data series, so no legend box is needed; the heading names it. The average is
 * a reference line, drawn in a different weight and dash and labelled directly, so it
 * is never distinguished by colour alone. `avgKw` must come from the calculation
 * service, not from arithmetic in this component.
 */

const W = 640;
const H = 220;
const PAD = { top: 18, right: 18, bottom: 30, left: 46 };
const WINDOW_MIN = 60;

export function CycleChart({
  onMin,
  offMin,
  kw,
  avgKw,
  stale = false,
}: {
  onMin: number;
  offMin: number;
  kw: number;
  /** Calculated by the service. Null while unavailable. */
  avgKw: number | null;
  /** True while a newer calculation is still in flight. */
  stale?: boolean;
}) {
  const clipId = useId();
  const svgRef = useRef<SVGSVGElement>(null);
  const [cursor, setCursor] = useState<number | null>(null);

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const period = onMin + offMin;
  const yMax = Math.max(kw, avgKw ?? 0) * 1.25 || 1;

  const x = (minute: number) => PAD.left + (minute / WINDOW_MIN) * plotW;
  const y = (value: number) => PAD.top + plotH - (value / yMax) * plotH;

  // Step outline of the duty pattern across the window.
  const steps: [number, number][] = [];
  for (let start = 0; start < WINDOW_MIN; start += period) {
    const onEnd = Math.min(start + onMin, WINDOW_MIN);
    steps.push([start, kw], [onEnd, kw]);
    if (onEnd >= WINDOW_MIN) break;
    const offEnd = Math.min(start + period, WINDOW_MIN);
    steps.push([onEnd, 0], [offEnd, 0]);
  }
  const line = steps.map(([t, v]) => `${x(t)},${y(v)}`).join(" ");
  const area = `${PAD.left},${y(0)} ${line} ${x(WINDOW_MIN)},${y(0)}`;

  const ticks = [0, 15, 30, 45, 60];
  const yTicks = [0, yMax / 2, yMax];

  /** Is the compressor running at this point in the cycle? */
  const runningAt = (minute: number) => minute % period < onMin;

  function track(e: React.PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg) return;
    const box = svg.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const minute = ((px - PAD.left) / plotW) * WINDOW_MIN;
    setCursor(minute >= 0 && minute <= WINDOW_MIN ? minute : null);
  }

  const readout =
    cursor === null
      ? null
      : { minute: cursor, running: runningAt(cursor), value: runningAt(cursor) ? kw : 0 };

  return (
    <figure className="m-0">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className={`w-full touch-pan-y transition-opacity duration-200 ${stale ? "opacity-60" : ""}`}
        role="img"
        aria-label={`Electrical input over one hour. The compressor runs for ${onMin} minutes drawing ${kw} kilowatts, then stops for ${offMin} minutes.${
          avgKw !== null ? ` The calculated average is ${avgKw.toFixed(2)} kilowatts.` : ""
        }`}
        onPointerMove={track}
        onPointerDown={track}
        onPointerLeave={() => setCursor(null)}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} />
          </clipPath>
        </defs>

        {/* Recessive grid and axes. */}
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={PAD.left} y1={y(v)} x2={W - PAD.right} y2={y(v)} stroke="#e2e2dc" strokeWidth={1} />
            <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#8e99a3">
              {v.toFixed(v >= 10 ? 0 : 1)}
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <text key={t} x={x(t)} y={H - 10} textAnchor="middle" fontSize="11" fill="#8e99a3">
            {t}
          </text>
        ))}
        <text x={PAD.left - 8} y={PAD.top - 6} textAnchor="end" fontSize="11" fill="#8e99a3">
          kW
        </text>
        <text x={W - PAD.right} y={H - 10} textAnchor="end" fontSize="11" fill="#8e99a3">
          minutes
        </text>

        <g clipPath={`url(#${clipId})`}>
          <polygon points={area} fill="#c7dfeb" fillOpacity={0.55} />
          <polyline points={line} fill="none" stroke="#10243a" strokeWidth={2} strokeLinejoin="round" />

          {/* Calculated average, from the service. Dashed and labelled, not colour-only. */}
          {avgKw !== null && (
            <>
              <line
                x1={PAD.left}
                y1={y(avgKw)}
                x2={W - PAD.right}
                y2={y(avgKw)}
                stroke="#64717d"
                strokeWidth={1.5}
                strokeDasharray="5 4"
              />
              <text x={W - PAD.right - 4} y={y(avgKw) - 7} textAnchor="end" fontSize="11.5" fill="#64717d">
                Average {avgKw.toFixed(2)} kW
              </text>
            </>
          )}

          {cursor !== null && (
            <line x1={x(cursor)} y1={PAD.top} x2={x(cursor)} y2={PAD.top + plotH} stroke="#10243a" strokeWidth={1} strokeOpacity={0.45} />
          )}
        </g>

        {readout && (
          <circle cx={x(readout.minute)} cy={y(readout.value)} r={4.5} fill="#10243a" stroke="#fff" strokeWidth={2} />
        )}
      </svg>

      <figcaption className="mt-2 flex min-h-[1.25rem] flex-wrap items-center gap-x-4 text-[13px] text-body">
        {readout ? (
          <span className="num">
            Minute {readout.minute.toFixed(0)} &middot; {readout.value.toFixed(2)} kW &middot;{" "}
            {readout.running ? "running" : "stopped"}
          </span>
        ) : (
          <span>Hover or tap the chart to read a point.</span>
        )}
      </figcaption>
    </figure>
  );
}
