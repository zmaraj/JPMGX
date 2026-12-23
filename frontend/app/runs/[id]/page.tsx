"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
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

function Block({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="border-t border-line pt-8">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
        {aside}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Disclosure({ title, items }: { title: string; items: string[] | string }) {
  const list = Array.isArray(items) ? items : [items];
  return (
    <details className="border-b border-line py-3 text-sm">
      <summary className="flex items-center justify-between text-ink">
        <span className="font-medium">{title}</span>
        <span className="text-faint">Show</span>
      </summary>
      <ul className="mt-3 space-y-1.5 text-muted">
        {list.map((t, i) => (
          <li key={i} className={title === "Equations" ? "font-mono text-[13px]" : ""}>{t}</li>
        ))}
      </ul>
    </details>
  );
}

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

  const seed = useCallback((r: Run, chosen: string | null, all: ModelInfo[]) => {
    const m = all.find((x) => x.id === chosen);
    const next: Record<string, string> = {};
    if (m) {
      for (const inp of m.inputs) {
        const fromRun = r.inputs && r.model_id === m.id ? r.inputs[inp.key] : undefined;
        const fromProposal = r.proposal.model_id === m.id ? r.proposal.values[inp.key]?.value : undefined;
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
      <div className="mx-auto max-w-3xl px-6 py-16">
        <p role="alert" className="text-bad">{loadError}</p>
        <Link href="/runs" className="mt-4 inline-block text-accent hover:underline">Back to requests</Link>
      </div>
    );
  }
  if (!run) return <div className="mx-auto max-w-3xl px-6 py-16 text-muted">Loading…</div>;

  const proposal = run.proposal;
  const result = run.result;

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
    <div className="mx-auto max-w-3xl space-y-10 px-6 pb-8 pt-14">
      <div>
        <Link href="/runs" className="text-sm text-muted hover:text-ink">← Requests</Link>
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="num text-[28px] font-semibold tracking-tight text-ink">{run.id}</h1>
          <span className="inline-flex items-center gap-2 text-sm font-medium text-ink">
            <span className={`h-2 w-2 rounded-full ${STATE_TONE[run.state]}`} aria-hidden />
            {STATE_LABEL[run.state]}
          </span>
        </div>
        <p className="mt-1 text-sm text-faint">{fmtDate(run.created_at)}</p>
      </div>

      {/* 1. Understood */}
      <Block title="1. What we understood">
        {run.problem_text && <p className="whitespace-pre-wrap border-l-2 border-line pl-4 text-ink">{run.problem_text}</p>}
        {run.files.length > 0 && (
          <ul className="mt-4 text-sm text-muted">
            {run.files.map((f, i) => (
              <li key={i}>{f.filename} <span className="text-faint">· {fmtBytes(f.bytes)}</span></li>
            ))}
          </ul>
        )}
        <p className="mt-5 text-muted">
          {proposal.model_id ? proposal.rationale : "No qualified model matches this problem as described. You can pick one below, or revise the description."}
        </p>
        <p className="mt-1 text-xs text-faint">
          We picked these numbers out of your description. Please check them and fix anything that looks wrong.
        </p>
        {proposal.warnings.length > 0 && (
          <ul className="mt-4 space-y-1 border-l-2 border-warn bg-[#faf4e6] px-4 py-3 text-sm text-warn">
            {proposal.warnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        )}
      </Block>

      {/* 2. Values */}
      <Block title="2. Check the numbers">
        {!model && editable && (
          <div>
            {!proposal.model_id && (
              <div className="border-l-2 border-accent bg-accent-soft px-5 py-4 text-sm text-ink">
                <p className="font-semibold">AGX does not have a model for this problem yet.</p>
                <p className="mt-1.5 text-muted">
                  AGX calculates only when a qualified model exists for the kind of problem. It does not
                  diagnose or advise on anything outside them (for example, noises, faults whose cause is
                  unknown, or general business questions). Your request has been saved so the need is recorded.
                </p>
                <p className="mt-1.5 text-muted">
                  If your problem is really one of the kinds below, choose it and enter the numbers. Otherwise,
                  <Link href="/start" className="ml-1 font-medium text-accent hover:underline">rewrite the description with numbers</Link>.
                </p>
              </div>
            )}
            <p className="mt-6 text-sm font-medium text-ink">Is your problem closest to one of these?</p>
            <div className="mt-3 divide-y divide-line border-y border-line">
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
                    className="flex w-full items-start justify-between gap-6 py-4 text-left hover:bg-wash"
                  >
                    <span>
                      <span className="block text-xs font-semibold uppercase tracking-[0.1em] text-amber-deep">{ex?.area}</span>
                      <span className="mt-0.5 block font-medium text-ink">{ex?.title ?? m.name}</span>
                      <span className="mt-0.5 block text-sm text-muted">{m.summary}</span>
                    </span>
                    <span className="mt-1 shrink-0 text-sm font-medium text-accent">Use this</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {model && (
          <>
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-sm font-medium text-ink">{EXAMPLES.find((e) => e.id === model.id)?.title ?? model.name}</p>
              {editable && run.state === "AWAITING_REVIEW" && (
                <button
                  type="button"
                  onClick={() => {
                    setModelId("");
                    seed(run, "", models);
                  }}
                  className="text-sm text-accent hover:underline"
                >
                  Choose a different model
                </button>
              )}
            </div>
            <p className="mt-1 text-sm text-muted">{model.summary}</p>
          </>
        )}
        {model && (
          <div className="mt-8 divide-y divide-line border-y border-line">
            {model.inputs.map((inp) => {
              const prov = proposal.model_id === model.id ? proposal.values[inp.key] : undefined;
              const fieldId = `in-${inp.key}`;
              const bad = errorField === inp.key;
              return (
                <div key={inp.key} className="grid gap-2 py-4 md:grid-cols-[1fr_11rem] md:items-start md:gap-8">
                  <div>
                    <label htmlFor={fieldId} className="text-sm font-medium text-ink">{inp.label}</label>
                    <p className="mt-0.5 text-xs text-faint">
                      {prov
                        ? <>Found in your description: “{prov.source_text}”{prov.note ? ` (${prov.note})` : ""}</>
                        : "Not found in your description. Please enter it."}
                    </p>
                    <p className="num mt-0.5 text-xs text-faint">Must be between {inp.min} and {inp.max} {inp.unit}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id={fieldId}
                      type="text"
                      inputMode="decimal"
                      disabled={!editable}
                      value={values[inp.key] ?? ""}
                      onChange={(e) => setValues({ ...values, [inp.key]: e.target.value })}
                      aria-invalid={bad}
                      className={`num text-right disabled:bg-wash ${bad ? "!border-bad" : ""}`}
                    />
                    <span className="w-10 shrink-0 text-sm text-muted">{inp.unit}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {editable && model && (
          <div className="mt-6 flex items-center gap-4">
            <button
              onClick={calculate}
              disabled={busy}
              className="rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-white hover:bg-accent-dark disabled:bg-[#aab3c2]"
            >
              {busy ? "Calculating…" : result ? "Recalculate" : "Calculate"}
            </button>
            <span className="text-xs text-faint">Calculated with tested formulas, not AI guesses.</span>
          </div>
        )}
        {error && <p role="alert" className="mt-5 border-l-2 border-bad bg-[#fbf1f0] px-4 py-3 text-sm text-bad">{error}</p>}
      </Block>

      {/* 3. Results */}
      {result && model && (() => {
        const plain = explain(result);
        const checks = result.verification.checks;
        const failed = checks.filter((c) => !c.passed);
        return (
        <Block title="3. Result">
          {plain && (
            <div className="border-l-2 border-accent bg-accent-soft px-6 py-5">
              <p className="font-display text-lg font-semibold leading-snug text-ink">{plain.headline}</p>
              <ul className="mt-3 space-y-1.5 text-ink">
                {plain.points.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
              <p className="mt-4 text-sm text-muted">{plain.caveat}</p>
            </div>
          )}

          <h3 className="mt-8 text-sm font-semibold text-ink">The numbers</h3>
          <table className="mt-2 w-full text-sm">
            <tbody className="num">
              {model.outputs.filter((o) => o.kind === "number").map((o) => {
                const v = result.outputs[o.key];
                return (
                  <tr key={o.key} className="border-b border-line">
                    <th scope="row" className="py-3 pr-4 text-left font-normal text-muted">{o.label}</th>
                    <td className="py-3 text-right font-medium text-ink">
                      {typeof v === "number" ? `${fmtNumber(v, o.decimals)} ${o.unit}` : String(v)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <p className="mt-6 flex items-start gap-2.5 text-sm">
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${failed.length ? "bg-bad" : "bg-ok"}`} aria-hidden />
            <span className="text-ink">
              {failed.length === 0
                ? `The calculation was double-checked: all ${checks.length} checks passed.`
                : `${failed.length} of ${checks.length} checks did not pass, so this result cannot be approved.`}
              <span className="block text-xs text-faint">
                These checks confirm the arithmetic is consistent. They do not confirm the real equipment behaves this way. The numbers come from what you entered, not from measurements.
              </span>
            </span>
          </p>

          <details className="mt-6 border-t border-line pt-4 text-sm">
            <summary className="flex items-center justify-between font-medium text-ink">
              <span>Technical details</span>
              <span className="text-faint">Show</span>
            </summary>
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-ink">Each check</h3>
              <ul className="mt-2 divide-y divide-line border-y border-line">
                {checks.map((c, i) => (
                  <li key={i} className="flex items-start gap-3 py-2">
                    <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${c.passed ? "bg-ok" : c.severity === "fail" ? "bg-bad" : "bg-warn"}`} aria-hidden />
                    <span className="flex-1">
                      <span className="text-ink">{sentence(c.name)}</span>
                      {!c.passed && <span className="ml-2 font-medium text-bad">{c.severity === "fail" ? "Failed" : "Warning"}</span>}
                      <span className="block text-xs text-faint">{c.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4">
                <Disclosure title="Equations" items={model.equations} />
                <Disclosure title="Assumptions" items={model.assumptions} />
                <Disclosure title="What this does not determine" items={model.not_inferred} />
                <Disclosure title="Evidence that would be needed" items={model.evidence_needed} />
              </div>
              <p className="mt-4 text-xs text-faint">Model version {result.model_version}</p>
              {run.ms_sha256 && <p className="mt-1 break-all font-mono text-[11px] text-faint">Fingerprint {run.ms_sha256}</p>}
            </div>
          </details>
        </Block>
        );
      })()}

      {/* 4. Decision */}
      {result && (
        <Block title="4. Your decision">
          {run.state === "EXECUTED" ? (
            <>
              {!result.verification.passed && (
                <p className="mb-4 text-sm text-bad">A check did not pass, so this result cannot be approved.</p>
              )}
              <label htmlFor="note" className="text-sm font-medium text-ink">Note <span className="font-normal text-faint">(optional)</span></label>
              <input id="note" type="text" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} className="mt-1.5" />
              <div className="mt-5 flex flex-wrap gap-3">
                <button onClick={() => decide("approve")} disabled={busy || !result.verification.passed}
                  className="rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-dark disabled:cursor-not-allowed disabled:bg-[#aab3c2]">Approve</button>
                <button onClick={() => decide("revise")} disabled={busy}
                  className="rounded-full border border-[#d5dbe5] px-5 py-2.5 text-sm font-medium text-ink hover:border-ink">Request revision</button>
                <button onClick={() => decide("reject")} disabled={busy}
                  className="rounded-full border border-[#d5dbe5] px-5 py-2.5 text-sm font-medium text-bad hover:border-bad">Reject</button>
              </div>
              <ul className="mt-4 space-y-1 text-xs text-faint">
                <li><span className="font-medium text-muted">Approve:</span> you accept these numbers.</li>
                <li><span className="font-medium text-muted">Request revision:</span> something looks wrong and needs changing.</li>
                <li><span className="font-medium text-muted">Reject:</span> do not use this result.</li>
                <li>Any choice closes this request. It cannot be edited afterwards.</li>
              </ul>
            </>
          ) : (
            <p className="text-ink">
              {STATE_LABEL[run.state]}
              {run.decided_at && <span className="text-faint"> · {fmtDate(run.decided_at)}</span>}
              {run.decision_note && <span className="mt-1 block text-muted">“{run.decision_note}”</span>}
            </p>
          )}
        </Block>
      )}

      {/* Audit */}
      <details className="border-t border-line pt-6">
        <summary className="flex items-center justify-between font-display text-lg font-semibold text-ink">
          <span>History</span>
          <span className="text-sm font-normal text-faint">Show</span>
        </summary>
        <ol className="mt-5 space-y-3 text-sm">
          {run.events.map((e, i) => (
            <li key={i} className="flex gap-4">
              <span className="num w-44 shrink-0 text-faint">{fmtDate(e.ts)}</span>
              <span className="text-ink">{EVENT_LABEL[e.type] ?? e.type}</span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
