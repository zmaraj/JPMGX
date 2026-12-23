"use client";

import { useEffect, useRef, useState } from "react";
import { api, type Result } from "@/lib/api";
import { fmtNumber } from "@/lib/format";

/** The worked example from the manual, and the answer the API returns for it. */
const SEED_INPUTS = { on_min: 3, off_min: 7, kw: 2.5 };
const SEED_OUTPUTS: Record<string, number> = {
  period_min: 10,
  cycles_per_h: 6,
  duty_pct: 30,
  avg_kw: 0.75,
};

const SLIDERS = [
  { key: "on_min", label: "Runs for", unit: "min", min: 1, max: 20, step: 1 },
  { key: "off_min", label: "Then off for", unit: "min", min: 1, max: 30, step: 1 },
  { key: "kw", label: "While running it draws", unit: "kW", min: 0.5, max: 10, step: 0.1 },
] as const;

/** Labels and units match the model's own output spec in the backend. */
const ROWS = [
  { key: "period_min", label: "Cycle period", unit: "min" },
  { key: "cycles_per_h", label: "Cycles per hour", unit: "/h" },
  { key: "duty_pct", label: "Operating duty", unit: "%" },
  { key: "avg_kw", label: "Average input", unit: "kW" },
];

type Status = "checking" | "live" | "offline";

/**
 * The compressor example, live. Moving a slider asks the backend to run the real model;
 * the browser never does the arithmetic itself, so there is still only one copy of the
 * math. If the API cannot be reached the sliders lock and the card says so, rather than
 * leaving old numbers on screen as though they were fresh.
 */
export function LiveDemo() {
  const [inputs, setInputs] = useState<Record<string, number>>(SEED_INPUTS);
  const [outputs, setOutputs] = useState<Record<string, number | string>>(SEED_OUTPUTS);
  const [checks, setChecks] = useState<{ passed: boolean; count: number } | null>(null);
  const [status, setStatus] = useState<Status>("checking");
  const [busy, setBusy] = useState(false);
  const latest = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function apply(result: Result) {
    setOutputs(result.outputs);
    setChecks({ passed: result.verification.passed, count: result.verification.checks.length });
  }

  // Confirm the API is reachable before the sliders are offered.
  useEffect(() => {
    let cancelled = false;
    api
      .simulate("cycling_v1", SEED_INPUTS)
      .then((result) => {
        if (cancelled) return;
        apply(result);
        setStatus("live");
      })
      .catch(() => {
        if (!cancelled) setStatus("offline");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  function change(key: string, value: number) {
    const next = { ...inputs, [key]: value };
    setInputs(next);
    if (status !== "live") return;

    setBusy(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const ticket = ++latest.current;
      api
        .simulate("cycling_v1", next)
        .then((result) => {
          if (ticket !== latest.current) return; // a newer answer already landed
          apply(result);
          setBusy(false);
        })
        .catch(() => {
          if (ticket !== latest.current) return;
          setStatus("offline");
          setBusy(false);
        });
    }, 180);
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-[0_26px_60px_-28px_rgba(22,27,36,0.5)]">
      <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
        <p className="text-sm font-semibold text-ink">Try it right here</p>
        <span className="flex items-center gap-2 text-xs text-faint">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              status === "live" ? "bg-ok" : status === "offline" ? "bg-faint" : "bg-amber"
            }`}
            aria-hidden
          />
          {status === "live" ? (busy ? "Calculating" : "Live") : status === "offline" ? "Example only" : "Connecting"}
        </span>
      </div>

      <div className="space-y-4 px-6 py-5">
        {SLIDERS.map((s) => (
          <label key={s.key} className="block">
            <span className="flex items-baseline justify-between text-sm">
              <span className="text-muted">{s.label}</span>
              <span className="num font-medium text-ink">
                {s.step < 1 ? inputs[s.key].toFixed(1) : inputs[s.key]} {s.unit}
              </span>
            </span>
            <input
              type="range"
              className="mt-2"
              min={s.min}
              max={s.max}
              step={s.step}
              value={inputs[s.key]}
              disabled={status !== "live"}
              onChange={(e) => change(s.key, Number(e.target.value))}
            />
          </label>
        ))}
      </div>

      <table className="w-full border-t border-line text-sm">
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.key} className="border-b border-line last:border-b-0">
              <th scope="row" className="px-6 py-2.5 text-left font-normal text-muted">
                {row.label}
              </th>
              <td className="num px-6 py-2.5 text-right font-semibold text-ink tabular-nums">
                {typeof outputs[row.key] === "number" ? fmtNumber(outputs[row.key] as number) : "—"}
                <span className="ml-1 font-normal text-faint">{row.unit}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="bg-wash px-6 py-3.5 text-xs">
        {status === "offline" ? (
          <span className="text-faint">
            Showing the saved example. Start the calculation service to move the sliders.
          </span>
        ) : checks ? (
          <span className={checks.passed ? "text-ok" : "text-bad"}>
            {checks.passed ? `All ${checks.count} checks passed` : "A check did not pass"}
            <span className="text-faint"> · calculated by the service, not this page</span>
          </span>
        ) : (
          <span className="text-faint">Checking the calculation service…</span>
        )}
      </div>
    </div>
  );
}
