"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Photograph } from "@/components/Photograph";
import { Schematic } from "@/components/Schematic";
import { StatusDot, StatusLabel } from "@/components/primitives";
import { api, ApiError, type ModelInfo, type Run } from "@/lib/api";
import { EXAMPLES } from "@/lib/examples";
import { explain } from "@/lib/plain";
import {
  EVENT_LABEL,
  fmtBytes,
  fmtDate,
  fmtNumber,
  sentence,
  STATE_LABEL,
  STATE_TONE,
} from "@/lib/format";

/**
 * The engineering workbench for one request, directive section 14.
 *
 * Desktop uses three columns: model and parameters on the left, the request and its
 * visualisation in the centre, calculated results and the decision on the right, with
 * verification, equations and history in a lower panel. On narrow screens the columns
 * stack rather than being squeezed, as section 14 requires.
 *
 * The analyse, execute and decide logic is carried over unchanged from the working
 * implementation; only the presentation is reorganised.
 */

function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`border border-rule bg-white ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-rule px-5 py-3">
        <h2 className="text-[13px] font-semibold text-body">{title}</h2>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

/** Models that have a schematic drawing to stand in for a photograph. */
const SCHEMATIC_FOR_MODEL = new Set([
  "cycling_v1",
  "cooling_cop_v1",
  "radio_horizon_v1",
  "drone_hover_v1",
  "ideal_capacitor_endpoint_v1",
  "pump_affinity_v1",
]);

const LOWER_TABS = ["Verification", "Equations and limits", "History"] as const;
type LowerTab = (typeof LOWER_TABS)[number];

export default function RunPage() {
  const { id } = useParams<{ id: string }>();
  const [run, setRun] = useState<Run | null>(null);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [modelId, setModelId] = useState<string>("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [lowerTab, setLowerTab] = useState<LowerTab>("Verification");

  const seed = useCallback((r: Run, chosen: string | null, all: ModelInfo[]) => {
    const m = all.find((x) => x.id === chosen);
    const next: Record<string, string> = {};
    if (m) {
      for (const inp of m.inputs) {
        const fromRun = r.inputs && r.model_id === m.id ? r.inputs[inp.key] : undefined;
        const fromProposal =
          r.proposal.model_id === m.id ? r.proposal.values[inp.key]?.value : undefined;
        const v = fromRun ?? fromProposal;
        next[inp.key] = v === undefined ? "" : String(v);
      }
    }
    setValues(next);
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([api.run(id), api.models()])
      .then(([r, m]) => {
        if (!alive) return;
        setRun(r);
        setModels(m);
        const chosen = r.model_id ?? r.proposal.model_id ?? "";
        setModelId(chosen);
        seed(r, chosen, m);
      })
      .catch((e) => alive && setLoadError(e.message));
    return () => {
      alive = false;
    };
  }, [id, seed]);

  const model = useMemo(() => models.find((m) => m.id === modelId), [models, modelId]);
  const editable = run?.state === "AWAITING_REVIEW" || run?.state === "EXECUTED";

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-16 lg:px-8">
        <StatusLabel tone="bad">Could not open this request</StatusLabel>
        <p role="alert" className="mt-3 text-body">
          {loadError}
        </p>
        <Link
          href="/jpmgx/runs"
          className="mt-5 inline-block border-b border-brand pb-0.5 font-medium text-navy"
        >
          Back to request history
        </Link>
      </div>
    );
  }
  if (!run) {
    return <div className="mx-auto max-w-3xl px-5 py-16 text-body lg:px-8">Loading&hellip;</div>;
  }

  const proposal = run.proposal;
  const result = run.result;
  const plain = result ? explain(result) : null;
  const checks = result?.verification.checks ?? [];
  const failed = checks.filter((c) => !c.passed);

  async function calculate() {
    if (!run || !model) return;
    setError(null);
    setErrorField(undefined);
    const parsed: Record<string, number> = {};
    for (const inp of model.inputs) {
      const raw = (values[inp.key] ?? "").trim().replace(/,/g, "");
      if (raw === "") {
        setError(`${inp.label} is required.`);
        setErrorField(inp.key);
        return;
      }
      const n = Number(raw);
      if (!Number.isFinite(n)) {
        setError(`${inp.label} must be a number.`);
        setErrorField(inp.key);
        return;
      }
      parsed[inp.key] = n;
    }
    setBusy(true);
    try {
      setRun(await api.execute(run.id, model.id, parsed));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      if (e instanceof ApiError) setErrorField(e.field);
    } finally {
      setBusy(false);
    }
  }

  async function decide(decision: "approve" | "reject" | "revise") {
    if (!run) return;
    setError(null);
    setBusy(true);
    try {
      setRun(await api.decide(run.id, decision, note));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-8 lg:px-8">
      {/* Request header */}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <Link href="/jpmgx/runs" className="text-[13px] text-body hover:text-navy">
            <span aria-hidden>&larr;</span> Request history
          </Link>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h1 className="num text-[26px] font-semibold tracking-tight text-navy">{run.id}</h1>
            <span className="inline-flex items-center gap-2 text-sm font-medium text-navy">
              <span className={`h-1.5 w-1.5 rounded-full ${STATE_TONE[run.state]}`} aria-hidden />
              {STATE_LABEL[run.state]}
            </span>
          </div>
          <p className="num mt-1 text-[13px] text-faint">{fmtDate(run.created_at)}</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-rule-strong bg-white px-4 text-[13px] font-medium text-navy transition-colors hover:border-navy hover:bg-pale print:hidden"
        >
          Print or save as PDF
        </button>
      </div>

      {/* Three panels on desktop, stacked on narrow screens */}
      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[21rem_minmax(0,1fr)_20rem]">
        {/* LEFT — model and parameters */}
        <Panel title="Model and parameters">
          {!model && editable && (
            <div>
              {!proposal.model_id && (
                <div className="border-l-2 border-navy bg-pale px-4 py-3 text-[13px]">
                  <p className="font-semibold text-navy">No model matches this problem yet.</p>
                  <p className="mt-1.5 leading-relaxed text-body">
                    AGX calculates only where a qualified model exists. Your request has been saved
                    so the need is on the record.
                  </p>
                </div>
              )}
              <p className="mt-4 text-[13px] font-medium text-navy">
                Is your problem closest to one of these?
              </p>
              <div className="mt-2 divide-y divide-rule border-y border-rule">
                {models.map((m) => {
                  const ex = EXAMPLES.find((e) => e.id === m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setModelId(m.id);
                        seed(run, m.id, models);
                      }}
                      className="w-full py-3 text-left transition-colors hover:bg-offwhite"
                    >
                      <span className="block text-[11px] text-faint">{ex?.area}</span>
                      <span className="mt-0.5 block text-[14px] font-medium text-navy">
                        {ex?.title ?? m.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {model && (
            <>
              <p className="text-[14px] font-medium text-navy">
                {EXAMPLES.find((e) => e.id === model.id)?.title ?? model.name}
              </p>
              {editable && run.state === "AWAITING_REVIEW" && (
                <button
                  type="button"
                  onClick={() => {
                    setModelId("");
                    seed(run, "", models);
                  }}
                  className="mt-2 text-[13px] text-navy hover:underline"
                >
                  Choose a different model
                </button>
              )}

              <div className="mt-5 space-y-4 border-t border-rule pt-5">
                {model.inputs.map((inp) => {
                  const prov = proposal.model_id === model.id ? proposal.values[inp.key] : undefined;
                  const fieldId = `in-${inp.key}`;
                  const bad = errorField === inp.key;
                  return (
                    <div key={inp.key}>
                      <label htmlFor={fieldId} className="text-[13px] font-medium text-navy">
                        {inp.label}
                      </label>
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          id={fieldId}
                          type="text"
                          inputMode="decimal"
                          disabled={!editable}
                          value={values[inp.key] ?? ""}
                          onChange={(e) => setValues({ ...values, [inp.key]: e.target.value })}
                          aria-invalid={bad}
                          aria-describedby={`${fieldId}-help`}
                          className={`num text-right ${bad ? "!border-bad" : ""}`}
                        />
                        <span className="w-10 shrink-0 text-[13px] text-body">{inp.unit}</span>
                      </div>
                      <p
                        id={`${fieldId}-help`}
                        className="mt-1 text-[11px] leading-snug text-faint"
                      >
                        {prov ? (
                          <>
                            From your description: &ldquo;{prov.source_text}&rdquo;
                            {prov.note ? ` (${prov.note})` : ""}
                          </>
                        ) : (
                          "Not found in your description."
                        )}
                        <span className="num block">
                          Between {inp.min} and {inp.max} {inp.unit}
                        </span>
                      </p>
                    </div>
                  );
                })}
              </div>

              {editable && (
                <div className="mt-5 border-t border-rule pt-5">
                  <button
                    onClick={calculate}
                    disabled={busy}
                    className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-brand px-5 text-[14px] font-medium text-navy transition-colors hover:bg-steel-light disabled:cursor-not-allowed disabled:bg-disabled disabled:text-on-disabled"
                  >
                    {busy ? "Calculating…" : result ? "Recalculate" : "Calculate"}
                  </button>
                  <p className="mt-2 text-[11px] leading-snug text-faint">
                    Computed by tested software in the calculation service.
                  </p>
                </div>
              )}
            </>
          )}

          {error && (
            <p
              role="alert"
              className="mt-4 border-l-2 border-bad bg-[#fbf1f0] px-3 py-2 text-[13px] text-bad"
            >
              {error}
            </p>
          )}
        </Panel>

        {/* CENTRE — the request and its visualisation */}
        <div className="space-y-5">
          <Panel title="The request">
            {run.problem_text && (
              <p className="whitespace-pre-wrap border-l-2 border-rule pl-4 text-[15px] leading-relaxed text-navy">
                {run.problem_text}
              </p>
            )}
            {run.files.length > 0 && (
              <ul className="mt-4 space-y-1 text-[13px] text-body">
                {run.files.map((f, i) => (
                  <li key={i}>
                    {f.filename} <span className="text-faint">· {fmtBytes(f.bytes)}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-[14px] leading-relaxed text-body">
              {proposal.model_id
                ? proposal.rationale
                : "No qualified model matches this problem as described. Choose one on the left, or revise the description."}
            </p>
            {proposal.warnings.length > 0 && (
              <ul className="mt-4 space-y-1 border-l-2 border-warn bg-[#faf4e6] px-4 py-3 text-[13px] text-warn">
                {proposal.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            )}
          </Panel>

          {plain && (
            <Panel title="What this means">
              <p className="serif text-[1.25rem] leading-snug text-navy">{plain.headline}</p>
              <ul className="mt-4 space-y-2 text-[15px] leading-relaxed text-navy">
                {plain.points.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
              <p className="mt-4 border-t border-rule pt-4 text-[13px] leading-relaxed text-body">
                {plain.caveat}
              </p>
            </Panel>
          )}

          {/* Only shown when there is something to show: an empty framed box reads
              as a loading failure. Falls back to the model's schematic where no
              licensed photograph has been cleared for that equipment. */}
          {model && (
            <Panel title="Equipment">
              <Photograph
                id={`equipment-${model.id}`}
                brief={`Photograph of the equipment this model applies to: ${model.name}.`}
                aspect="16/9"
                sizes="(min-width: 1024px) 640px, 100vw"
                fallback={
                  SCHEMATIC_FOR_MODEL.has(model.id) ? (
                    <Schematic
                      kind={model.id as Parameters<typeof Schematic>[0]["kind"]}
                      aspect="16/9"
                    />
                  ) : null
                }
              />
            </Panel>
          )}
        </div>

        {/* RIGHT — results and decision */}
        <div className="space-y-5">
          <Panel title="Calculated result">
            {result && model ? (
              <>
                <table className="w-full text-[13px]">
                  <tbody>
                    {model.outputs
                      .filter((o) => o.kind === "number")
                      .map((o) => {
                        const v = result.outputs[o.key];
                        return (
                          <tr key={o.key} className="border-b border-rule last:border-b-0">
                            <th scope="row" className="py-2 pr-3 text-left font-normal text-body">
                              {o.label}
                            </th>
                            <td className="num py-2 text-right font-semibold text-navy">
                              {typeof v === "number" ? (
                                <>
                                  {fmtNumber(v, o.decimals)}
                                  <span className="ml-1 font-normal text-faint">{o.unit}</span>
                                </>
                              ) : (
                                String(v)
                              )}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
                <div className="mt-4 border-t border-rule pt-4">
                  <StatusLabel tone={failed.length ? "bad" : "ok"}>
                    {failed.length === 0
                      ? `All ${checks.length} checks passed`
                      : `${failed.length} of ${checks.length} checks failed`}
                  </StatusLabel>
                  <p className="mt-2 text-[11px] leading-snug text-faint">
                    These confirm the arithmetic is consistent and physically plausible. They do not
                    confirm the real equipment behaves this way, and the values are the ones you
                    entered, not measurements.
                  </p>
                </div>
              </>
            ) : (
              <p className="text-[13px] text-faint">
                Confirm the parameters on the left, then run the calculation.
              </p>
            )}
          </Panel>

          {result && (
            <Panel title="Decision">
              {run.state === "EXECUTED" ? (
                <>
                  {!result.verification.passed && (
                    <p className="mb-3 text-[13px] text-bad">
                      A check did not pass, so this result cannot be approved.
                    </p>
                  )}
                  <label htmlFor="note" className="text-[13px] font-medium text-navy">
                    Note <span className="font-normal text-faint">(optional)</span>
                  </label>
                  <input
                    id="note"
                    type="text"
                    value={note}
                    maxLength={1000}
                    onChange={(e) => setNote(e.target.value)}
                    className="mt-1.5"
                  />
                  <div className="mt-4 space-y-2">
                    <button
                      onClick={() => decide("approve")}
                      disabled={busy || !result.verification.passed}
                      className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-navy px-4 text-[14px] font-medium text-white transition-colors hover:bg-navy-deep disabled:cursor-not-allowed disabled:bg-disabled disabled:text-on-disabled"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => decide("revise")}
                      disabled={busy}
                      className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-rule-strong px-4 text-[14px] font-medium text-navy transition-colors hover:border-navy hover:bg-pale"
                    >
                      Request revision
                    </button>
                    <button
                      onClick={() => decide("reject")}
                      disabled={busy}
                      className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-rule-strong px-4 text-[14px] font-medium text-bad transition-colors hover:border-bad hover:bg-pale"
                    >
                      Reject
                    </button>
                  </div>
                  <p className="mt-3 text-[11px] leading-snug text-faint">
                    Any choice closes this request. It cannot be edited afterwards.
                  </p>
                </>
              ) : (
                <div className="text-[14px]">
                  <p className="font-medium text-navy">{STATE_LABEL[run.state]}</p>
                  {run.decided_at && (
                    <p className="num mt-1 text-[13px] text-faint">{fmtDate(run.decided_at)}</p>
                  )}
                  {run.decision_note && (
                    <p className="mt-2 text-[13px] text-body">&ldquo;{run.decision_note}&rdquo;</p>
                  )}
                </div>
              )}
            </Panel>
          )}
        </div>
      </div>

      {/* LOWER — verification, equations, history */}
      <section className="mt-5 border border-rule bg-white">
        <div
          className="flex overflow-x-auto border-b border-rule"
          role="tablist"
          aria-label="Technical detail"
        >
          {LOWER_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={lowerTab === tab}
              onClick={() => setLowerTab(tab)}
              className={`-mb-px shrink-0 border-b-2 px-5 py-3 text-[13px] font-medium transition-colors ${
                lowerTab === tab
                  ? "border-navy text-navy"
                  : "border-transparent text-body hover:text-navy"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="p-5">
          {lowerTab === "Verification" &&
            (checks.length === 0 ? (
              <p className="text-[13px] text-faint">
                Verification checks appear here once the calculation has run.
              </p>
            ) : (
              <>
                <ul className="divide-y divide-rule border-y border-rule">
                  {checks.map((c, i) => (
                    <li key={i} className="flex items-start gap-3 py-2.5">
                      <span className="mt-1.5">
                        <StatusDot tone={c.passed ? "ok" : c.severity === "fail" ? "bad" : "warn"} />
                      </span>
                      <span className="flex-1 text-[13px]">
                        <span className="text-navy">{sentence(c.name)}</span>
                        {!c.passed && (
                          <span className="ml-2 font-medium text-bad">
                            {c.severity === "fail" ? "Failed" : "Warning"}
                          </span>
                        )}
                        <span className="block font-mono text-[11px] text-faint">{c.detail}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                {result && (
                  <p className="num mt-4 text-[11px] text-faint">
                    Model version {result.model_version}
                    {run.ms_sha256 && (
                      <span className="mt-1 block break-all font-mono">
                        Structure fingerprint {run.ms_sha256}
                      </span>
                    )}
                  </p>
                )}
              </>
            ))}

          {lowerTab === "Equations and limits" &&
            (model ? (
              <div className="grid gap-8 lg:grid-cols-2">
                <div>
                  <p className="text-[13px] font-semibold text-body">Governing equations</p>
                  <ul className="mt-3 space-y-2">
                    {model.equations.map((eq) => (
                      <li key={eq} className="bg-offwhite px-3 py-2 font-mono text-[12px] text-navy">
                        {eq}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 text-[13px] font-semibold text-body">Assumptions</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-body">
                    {model.assumptions.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[13px] font-semibold text-body">Not determined by this model</p>
                  <p className="mt-2 text-[13px] leading-relaxed text-body">{model.not_inferred}</p>
                  <p className="mt-5 text-[13px] font-semibold text-body">
                    Evidence that would be needed
                  </p>
                  <p className="mt-2 text-[13px] leading-relaxed text-body">
                    {model.evidence_needed}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-faint">
                Choose a calculation model to see its equations and limits.
              </p>
            ))}

          {lowerTab === "History" && (
            <ol className="space-y-2.5 text-[13px]">
              {run.events.map((e, i) => (
                <li key={i} className="flex flex-wrap gap-x-4">
                  <span className="num w-44 shrink-0 text-faint">{fmtDate(e.ts)}</span>
                  <span className="text-navy">{EVENT_LABEL[e.type] ?? e.type}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </div>
  );
}
