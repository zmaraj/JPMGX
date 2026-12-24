"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StatusLabel } from "@/components/primitives";
import { api, type CustomRequestSummary, type RunSummary } from "@/lib/api";
import { fmtDate, STATE_LABEL, STATE_TONE } from "@/lib/format";

/**
 * Request history.
 *
 * Two kinds of record live side by side and must stay visibly distinct: a calculation
 * run, which has a model and a result, and a custom engineering request, which has
 * neither because no qualified model covered it. Both are listed so a submitted
 * request can always be found again, but a custom request is never shown with a model
 * or a decision it does not have.
 */
export default function Runs() {
  const [runs, setRuns] = useState<RunSummary[] | null>(null);
  const [custom, setCustom] = useState<CustomRequestSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.runs(), api.customRequests()])
      .then(([r, c]) => {
        if (cancelled) return;
        setRuns(r);
        setCustom(c);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load your requests.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loading = !error && (runs === null || custom === null);
  const empty = runs?.length === 0 && custom?.length === 0;

  return (
    <div className="mx-auto max-w-4xl px-6 pb-16 pt-12 lg:pt-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="serif text-[clamp(1.875rem,3.4vw,2.5rem)] leading-[1.1]">Your requests</h1>
        <Link
          href="/jpmgx/start"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-brand px-5 text-[15px] font-medium text-navy transition-colors hover:bg-steel-light"
        >
          New request
        </Link>
      </div>

      {error && (
        <div className="mt-8 rounded-lg border border-rule bg-pale p-5">
          <StatusLabel tone="bad">Could not load your requests</StatusLabel>
          <p className="mt-2 text-[14px] text-body">{error}</p>
        </div>
      )}
      {loading && <p className="mt-8 text-body">Loading&hellip;</p>}
      {empty && (
        <p className="mt-8 text-body">
          No requests yet.{" "}
          <Link href="/jpmgx/start" className="border-b-2 border-brand pb-0.5 font-medium text-navy">
            Start one.
          </Link>
        </p>
      )}

      {runs && runs.length > 0 && (
        <section className="mt-10">
          <h2 className="text-[13px] font-semibold text-steel">Calculations</h2>
          <table className="mt-3 w-full border-t border-rule text-left text-sm">
            <thead>
              <tr className="border-b border-rule text-[12px] text-faint">
                <th className="py-3 pr-4 font-medium">Request</th>
                <th className="py-3 pr-4 font-medium">Model</th>
                <th className="py-3 pr-4 font-medium">Created</th>
                <th className="py-3 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.id} className="border-b border-rule">
                  <td className="py-4 pr-4 font-medium">
                    <Link className="num text-navy hover:underline" href={`/jpmgx/runs/${r.id}`}>
                      {r.id}
                    </Link>
                  </td>
                  <td className="py-4 pr-4 text-body">{r.model_id ?? "No model chosen"}</td>
                  <td className="num py-4 pr-4 text-body">{fmtDate(r.created_at)}</td>
                  <td className="py-4 text-right">
                    <span className="inline-flex items-center gap-2 text-navy">
                      <span className={`h-1.5 w-1.5 rounded-full ${STATE_TONE[r.state]}`} aria-hidden />
                      {STATE_LABEL[r.state]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {custom && custom.length > 0 && (
        <section className="mt-12">
          <h2 className="text-[13px] font-semibold text-steel">Custom engineering requests</h2>
          <p className="mt-1.5 text-[14px] text-body">
            Recorded for assessment. These have no calculation, because no qualified model covered
            them.
          </p>
          <table className="mt-3 w-full border-t border-rule text-left text-sm">
            <thead>
              <tr className="border-b border-rule text-[12px] text-faint">
                <th className="py-3 pr-4 font-medium">Request</th>
                <th className="py-3 pr-4 font-medium">Industry</th>
                <th className="py-3 pr-4 font-medium">Created</th>
                <th className="py-3 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {custom.map((c) => (
                <tr key={c.id} className="border-b border-rule">
                  <td className="py-4 pr-4 font-medium">
                    <Link className="num text-navy hover:underline" href={`/jpmgx/requests/${c.id}`}>
                      {c.id}
                    </Link>
                  </td>
                  <td className="py-4 pr-4 text-body">{c.industry_name}</td>
                  <td className="num py-4 pr-4 text-body">{fmtDate(c.created_at)}</td>
                  <td className="py-4 text-right">
                    <StatusLabel tone="warn">Received for assessment</StatusLabel>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
