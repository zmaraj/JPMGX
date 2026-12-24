"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CycleChart } from "@/components/charts/CycleChart";
import { Photograph } from "@/components/Photograph";
import { StatusLabel } from "@/components/primitives";
import { api, type Result } from "@/lib/api";
import { fmtNumber } from "@/lib/format";

/**
 * The homepage engineering demonstration, directive section 9.5.
 *
 * Every number shown here is returned by the calculation service. This component
 * never performs the arithmetic itself, so there remains one implementation of the
 * mathematics. If the service cannot be reached the controls lock and the panel says
 * so; it does not leave previous values on screen as though they were current, and it
 * does not fabricate a result (section 23).
 */

const DEFAULTS = { on_min: 3, off_min: 7, kw: 2.5 };

const CONTROLS = [
  { key: "on_min", label: "Run time", unit: "min", min: 1, max: 20, step: 1 },
  { key: "off_min", label: "Off time", unit: "min", min: 1, max: 30, step: 1 },
  { key: "kw", label: "Input while running", unit: "kW", min: 0.5, max: 10, step: 0.1 },
] as const;

/** Labels and units mirror the model's own output specification in the backend. */
const OUTPUTS = [
  { key: "period_min", label: "Cycle period", unit: "min" },
  { key: "cycles_per_h", label: "Cycles per hour", unit: "/h" },
  { key: "duty_pct", label: "Operating duty", unit: "%" },
  { key: "avg_kw", label: "Average input", unit: "kW" },
];

export function Demonstration() {
  const [inputs, setInputs] = useState<Record<string, number>>(DEFAULTS);
  const [result, setResult] = useState<Result | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "pending" | "unavailable">("loading");
  const [message, setMessage] = useState<string | null>(null);
  const ticket = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function run(next: Record<string, number>, mine: number) {
    api
      .simulate("cycling_v1", next)
      .then((res) => {
        if (mine !== ticket.current) return; // a newer calculation already returned
        setResult(res);
        setState("ready");
        setMessage(null);
      })
      .catch((err: unknown) => {
        if (mine !== ticket.current) return;
        setResult(null);
        setState("unavailable");
        setMessage(err instanceof Error ? err.message : "The calculation service is unavailable.");
      });
  }

  useEffect(() => {
    run(DEFAULTS, ++ticket.current);
    return () => clearTimeout(timer.current);
  }, []);

  function change(key: string, value: number) {
    const next = { ...inputs, [key]: value };
    setInputs(next);
    if (state === "unavailable") return;
    setState("pending");
    clearTimeout(timer.current);
    const mine = ++ticket.current;
    timer.current = setTimeout(() => run(next, mine), 160);
  }

  function retry() {
    setState("loading");
    setMessage(null);
    run(inputs, ++ticket.current);
  }

  const outputs = result?.outputs ?? null;
  const checks = result?.verification;
  const avgKw = typeof outputs?.avg_kw === "number" ? outputs.avg_kw : null;
  const locked = state === "unavailable" || state === "loading";

  return (
    <div className="border border-rule bg-white">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Visualisation */}
        <div className="border-b border-rule p-6 lg:border-b-0 lg:border-r">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-[15px] font-semibold text-navy">Electrical input over one hour</h3>
            <span className="text-[13px] text-body">
              {state === "ready" && "Calculated by the service"}
              {state === "pending" && "Calculating…"}
              {state === "loading" && "Connecting…"}
              {state === "unavailable" && "Service unavailable"}
            </span>
          </div>
          <div className="mt-4">
            <CycleChart
              onMin={inputs.on_min}
              offMin={inputs.off_min}
              kw={inputs.kw}
              avgKw={avgKw}
              stale={state === "pending" || locked}
            />
          </div>

          <div className="mt-5 border-t border-rule pt-5">
            <p className="text-[13px] font-semibold text-body">Equipment</p>
            <div className="mt-3">
              <Photograph
                id="demo-compressor"
                brief="Commercial compressor or condensing unit with the service panel open, showing the compressor and electrical connections."
                aspect="16/7"
                sizes="(min-width: 1024px) 620px, 100vw"
              />
            </div>
          </div>
        </div>

        {/* Controls and results */}
        <div className="flex flex-col">
          <div className="border-b border-rule p-6">
            <p className="text-[13px] font-semibold text-body">Operating parameters</p>
            <div className="mt-4 space-y-5">
              {CONTROLS.map((c) => (
                <div key={c.key}>
                  <label htmlFor={`demo-${c.key}`} className="flex items-baseline justify-between text-sm">
                    <span className="text-navy">{c.label}</span>
                    <span className="num font-medium text-navy">
                      {c.step < 1 ? inputs[c.key].toFixed(1) : inputs[c.key]} {c.unit}
                    </span>
                  </label>
                  <input
                    id={`demo-${c.key}`}
                    type="range"
                    className="mt-2.5"
                    min={c.min}
                    max={c.max}
                    step={c.step}
                    value={inputs[c.key]}
                    disabled={locked}
                    onChange={(e) => change(c.key, Number(e.target.value))}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="border-b border-rule p-6">
            <p className="text-[13px] font-semibold text-body">Calculated result</p>
            <table className="mt-3 w-full text-sm">
              <tbody>
                {OUTPUTS.map((o) => (
                  <tr key={o.key} className="border-b border-rule last:border-b-0">
                    <th scope="row" className="py-2 text-left font-normal text-body">
                      {o.label}
                    </th>
                    <td className="num py-2 text-right font-medium text-navy">
                      {typeof outputs?.[o.key] === "number" ? (
                        <>
                          {fmtNumber(outputs[o.key] as number)}
                          <span className="ml-1 font-normal text-faint">{o.unit}</span>
                        </>
                      ) : (
                        <span className="text-faint">&mdash;</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-6">
            {state === "unavailable" ? (
              <div>
                <StatusLabel tone="bad">Not calculated</StatusLabel>
                <p className="mt-2 text-[13px] leading-relaxed text-body">{message}</p>
                <button
                  type="button"
                  onClick={retry}
                  className="mt-3 rounded-[2px] border border-rule-strong px-4 py-2 text-sm font-medium text-navy transition-colors hover:border-navy hover:text-navy"
                >
                  Try again
                </button>
              </div>
            ) : checks ? (
              <div>
                <StatusLabel tone={checks.passed ? "ok" : "bad"}>
                  {checks.passed
                    ? `${checks.checks.length} verification checks passed`
                    : "A verification check did not pass"}
                </StatusLabel>
                <p className="mt-2 text-[13px] leading-relaxed text-body">
                  Each result is recomputed by a separate algebraic route before it is shown, as an
                  internal consistency check.
                </p>
              </div>
            ) : (
              <p className="text-[13px] text-body">Contacting the calculation service&hellip;</p>
            )}

            <Link
              href="/jpmgx/start?example=cycling_v1"
              className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-medium text-navy"
            >
              <span className="border-b border-brand pb-0.5">Open this in the workbench</span>
              <span aria-hidden>&rarr;</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
