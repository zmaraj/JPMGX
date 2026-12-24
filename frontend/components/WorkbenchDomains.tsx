"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, type Domain } from "@/lib/api";

/** Every domain and model the running service offers, grouped for the workbench home. */
export function WorkbenchDomains() {
  const [domains, setDomains] = useState<Domain[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .domains()
      .then((d) => !cancelled && setDomains(d))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <p className="border border-rule bg-white p-5 text-[14px] text-body">
        The model registry could not be read because the calculation service is unavailable.
      </p>
    );
  }
  if (!domains) {
    return <p className="text-[14px] text-faint">Reading the model registry&hellip;</p>;
  }

  return (
    <div className="grid gap-px border border-rule bg-rule sm:grid-cols-2">
      {domains.map((domain) => (
        <section key={domain.id} className="bg-white p-5">
          <h3 className="text-[15px] font-semibold text-navy">{domain.name}</h3>
          <p className="mt-1.5 text-[13px] leading-relaxed text-body">{domain.summary}</p>
          <ul className="mt-3.5 space-y-2">
            {domain.models.map((model) => (
              <li key={model.id}>
                <Link
                  href={`/jpmgx/start?example=${model.id}`}
                  className="group flex items-baseline justify-between gap-3 text-[14px]"
                >
                  <span className="text-navy transition-colors group-hover:text-navy">
                    {model.name}
                  </span>
                  <span
                    aria-hidden
                    className="shrink-0 text-navy opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    &rarr;
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
