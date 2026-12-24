"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StatusLabel } from "@/components/primitives";
import { api, type Domain } from "@/lib/api";

/**
 * The calculation models registered for one industry, read from the live model
 * registry so the page can never claim a capability the service does not have.
 * A domain of `null` means nothing has been qualified for this area yet.
 */
export function DomainModels({ domainId }: { domainId: string | null }) {
  const [domain, setDomain] = useState<Domain | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!domainId) return;
    let cancelled = false;
    api
      .domains()
      .then((domains) => {
        if (cancelled) return;
        setDomain(domains.find((d) => d.id === domainId) ?? null);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "The calculation service is unavailable.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [domainId]);

  if (!domainId) {
    return (
      <div className="border border-rule bg-offwhite p-7">
        <StatusLabel tone="faint">No qualified model</StatusLabel>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-body">
          Nothing in this area has been qualified for AGX yet, so nothing here can be calculated
          today. A model reaches the registry only once its mathematics is implemented, tested
          against worked examples and checked by an independent recomputation.
        </p>
        <Link
          href="/contact"
          className="mt-4 inline-block border-b border-brand pb-0.5 text-[15px] font-medium text-navy"
        >
          Tell us what you need calculated
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-rule p-7">
        <StatusLabel tone="faint">Service unavailable</StatusLabel>
        <p className="mt-3 text-[15px] leading-relaxed text-body">{error}</p>
      </div>
    );
  }

  if (!domain) {
    return <p className="text-[15px] text-faint">Loading the model registry&hellip;</p>;
  }

  return (
    <div className="divide-y divide-rule border-y border-rule">
      {domain.models.map((model) => (
        <article key={model.id} className="py-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h3 className="text-[1.0625rem] font-semibold text-navy">{model.name}</h3>
            <span className="font-mono text-[12px] text-faint">{model.id}</span>
          </div>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-body">{model.summary}</p>
          <Link
            href={`/jpmgx/start?example=${model.id}`}
            className="mt-3 inline-block border-b border-brand pb-0.5 text-[15px] font-medium text-navy"
          >
            Run this model
          </Link>
        </article>
      ))}
    </div>
  );
}
