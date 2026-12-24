"use client";

import { useEffect, useState } from "react";
import { StatusLabel } from "@/components/primitives";
import { api, type Health } from "@/lib/api";

/**
 * Live readiness of the calculation service, directive section 23. When the service
 * cannot be reached the panel says so and offers a retry; it never implies the
 * platform is working when it is not.
 */
export function ServiceStatus() {
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api
      .health()
      .then((h) => !cancelled && setHealth(h))
      .catch((err: unknown) => {
        if (cancelled) return;
        setHealth(null);
        setError(err instanceof Error ? err.message : "The calculation service is unavailable.");
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  if (error) {
    return (
      <div className="border border-rule bg-white p-5">
        <StatusLabel tone="bad">Service unavailable</StatusLabel>
        <p className="mt-2.5 text-[13px] leading-relaxed text-body">{error}</p>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setAttempt((a) => a + 1);
          }}
          className="mt-3 rounded-[2px] border border-rule-strong px-3.5 py-1.5 text-[13px] font-medium text-navy transition-colors hover:border-navy hover:text-navy"
        >
          Check again
        </button>
      </div>
    );
  }

  if (!health) {
    return (
      <div className="border border-rule bg-white p-5">
        <p className="text-[13px] text-faint">Checking the service&hellip;</p>
      </div>
    );
  }

  const reader =
    health.interpreter === "llm"
      ? "Language model reader"
      : "Keyword reader (no external service)";
  const photos =
    health.reads_images === "ai"
      ? "Read by the language model"
      : health.reads_images === "ocr"
        ? "Text recognition available"
        : "Not read automatically";

  return (
    <div className="border border-rule bg-white p-5">
      <StatusLabel tone="ok">Service reachable</StatusLabel>
      <dl className="mt-4 space-y-2.5 text-[13px]">
        {[
          ["Calculation models", String(health.models)],
          ["Industry domains", String(health.domains)],
          ["Problem reader", reader],
          ["Photographs", photos],
        ].map(([term, value]) => (
          <div key={term} className="flex items-baseline justify-between gap-4">
            <dt className="text-body">{term}</dt>
            <dd className="text-right font-medium text-navy">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
