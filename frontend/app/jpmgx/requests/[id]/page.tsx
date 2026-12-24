"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { StatusLabel } from "@/components/primitives";
import { request, type CustomRequestRecord } from "@/lib/api";
import { EVENT_LABEL, fmtDate } from "@/lib/format";

/**
 * A recorded custom engineering request, directive V3.0 section 9.
 *
 * This page deliberately shows no result, no model and no verification, because none
 * exists: the request has been captured for assessment, not calculated. Presenting it
 * as anything more would be exactly what section 9 forbids.
 */
export default function CustomRequestPage() {
  const { id } = useParams<{ id: string }>();
  const [record, setRecord] = useState<CustomRequestRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    request<CustomRequestRecord>(`/custom-requests/${encodeURIComponent(id)}`)
      .then((r) => !cancelled && setRecord(r))
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not open this request.");
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <StatusLabel tone="bad">Could not open this request</StatusLabel>
        <p className="mt-3 text-body">{error}</p>
        <Link href="/jpmgx" className="mt-5 inline-block border-b-2 border-brand pb-0.5 font-medium text-navy">
          Back to the workbench
        </Link>
      </div>
    );
  }

  if (!record) {
    return <div className="mx-auto max-w-3xl px-6 py-16 text-body">Loading&hellip;</div>;
  }

  return (
    <div className="mx-auto max-w-3xl px-6 pb-20 pt-12 lg:pt-16">
      <Link href="/jpmgx" className="text-[13px] text-body hover:text-navy">
        <span aria-hidden>&larr;</span> Workbench
      </Link>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h1 className="num text-[26px] font-semibold tracking-tight text-navy">{record.id}</h1>
        <StatusLabel tone="warn">Received for assessment</StatusLabel>
      </div>
      <p className="num mt-1 text-[13px] text-faint">{fmtDate(record.created_at)}</p>

      <div className="mt-8 rounded-lg border-l-2 border-brand bg-pale px-5 py-4">
        <p className="text-[15px] leading-relaxed text-navy">
          This request has been recorded for custom engineering assessment. No calculation has
          been performed, because no qualified mathematical model covers it yet.
        </p>
      </div>

      <dl className="mt-8 divide-y divide-rule rounded-lg border border-rule text-[15px]">
        {[
          ["Industry", record.industry_name],
          ["Equipment", record.equipment || "Not specified"],
          [
            "Requested outputs",
            record.requested_outputs.length ? record.requested_outputs.join(", ") : "None selected",
          ],
        ].map(([term, value]) => (
          <div key={term} className="flex flex-wrap gap-x-4 px-5 py-3">
            <dt className="w-44 shrink-0 text-muted">{term}</dt>
            <dd className="min-w-0 flex-1 text-navy">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-8">
        <h2 className="text-[13px] font-semibold text-steel">Problem statement</h2>
        <p className="mt-2 whitespace-pre-wrap border-l-2 border-rule pl-4 text-[15px] leading-relaxed text-navy">
          {record.problem_text}
        </p>
      </section>

      <section className="mt-8 border-t border-rule pt-6">
        <h2 className="text-[13px] font-semibold text-steel">History</h2>
        <ol className="mt-3 space-y-2 text-[14px]">
          {record.events.map((e, i) => (
            <li key={i} className="flex flex-wrap gap-x-4">
              <span className="num w-44 shrink-0 text-faint">{fmtDate(e.ts)}</span>
              <span className="text-navy">
                {EVENT_LABEL[e.type] ?? "Request received for assessment"}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-10 flex flex-wrap gap-3 border-t border-rule pt-6">
        <Link
          href="/jpmgx/start"
          className="inline-flex min-h-[44px] items-center rounded-lg bg-brand px-6 text-[15px] font-medium text-navy transition-colors hover:bg-steel-light"
        >
          Start another request
        </Link>
        <Link
          href="/jpmgx"
          className="inline-flex min-h-[44px] items-center rounded-lg border border-rule-strong px-6 text-[15px] font-medium text-navy transition-colors hover:border-navy hover:bg-pale"
        >
          Back to the workbench
        </Link>
      </div>
    </div>
  );
}
