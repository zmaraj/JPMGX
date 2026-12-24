"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, type RunSummary } from "@/lib/api";
import { fmtDate, STATE_LABEL, STATE_TONE } from "@/lib/format";

export default function Runs() {
  const [runs, setRuns] = useState<RunSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.runs().then(setRuns).catch((e) => setError(e.message));
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-6 pb-8 pt-16">
      <div className="flex items-end justify-between">
        <h1 className="serif text-[34px] font-semibold tracking-tight text-navy">Your requests</h1>
        <Link href="/jpmgx/start" className="text-sm font-medium text-navy hover:underline">New request</Link>
      </div>
      {error && <p role="alert" className="mt-8 text-sm text-bad">{error}</p>}
      {!error && runs === null && <p className="mt-8 text-body">Loading…</p>}
      {runs && runs.length === 0 && (
        <p className="mt-8 text-body">No requests yet. <Link href="/jpmgx/start" className="text-navy hover:underline">Start one.</Link></p>
      )}
      {runs && runs.length > 0 && (
        <table className="mt-10 w-full border-t border-rule text-left text-sm">
          <thead>
            <tr className="border-b border-rule text-xs uppercase tracking-wide text-faint">
              <th className="py-3 pr-4 font-medium">Request</th>
              <th className="py-3 pr-4 font-medium">Model</th>
              <th className="py-3 pr-4 font-medium">Created</th>
              <th className="py-3 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((r) => (
              <tr key={r.id} className="border-b border-rule">
                <td className="py-4 pr-4 font-medium"><Link className="text-navy hover:underline" href={`/jpmgx/runs/${r.id}`}>{r.id}</Link></td>
                <td className="py-4 pr-4 text-body">{r.model_id ?? "No model chosen"}</td>
                <td className="num py-4 pr-4 text-body">{fmtDate(r.created_at)}</td>
                <td className="py-4 text-right">
                  <span className="inline-flex items-center gap-2 text-navy">
                    <span className={`h-1.5 w-1.5 rounded-[2px] ${STATE_TONE[r.state]}`} aria-hidden />
                    {STATE_LABEL[r.state]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
