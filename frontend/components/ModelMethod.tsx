"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StatusLabel } from "@/components/primitives";
import { api, type ModelInfo } from "@/lib/api";
import type { ResearchNote } from "@/lib/research";

/**
 * One method note. The editorial framing comes from lib/research.ts; the equations,
 * assumptions and stated limits are read from the running service, so a note can never
 * describe mathematics the software does not actually implement.
 */
export function ModelMethod({ note }: { note: ResearchNote }) {
  const [model, setModel] = useState<ModelInfo | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .model(note.modelId)
      .then((m) => !cancelled && setModel(m))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [note.modelId]);

  return (
    <article id={note.slug} className="scroll-mt-24 py-12">
      <div className="grid gap-8 lg:grid-cols-[18rem_1fr] lg:gap-16">
        <div>
          <p className="text-[13px] text-faint">{note.area}</p>
          <p className="num mt-2 text-[13px] text-faint">Model version {note.version}</p>
          <p className="mt-1 font-mono text-[12px] text-faint">{note.modelId}</p>
          <Link
            href={`/jpmgx/start?example=${note.modelId}`}
            className="mt-4 inline-block border-b border-brand pb-0.5 text-[15px] font-medium text-navy"
          >
            Run this model
          </Link>
        </div>

        <div>
          <h2 className="serif text-[clamp(1.4rem,2.4vw,1.875rem)] leading-snug text-navy">
            {note.title}
          </h2>
          <p className="mt-4 max-w-2xl text-[1.0625rem] leading-relaxed text-body">{note.summary}</p>

          {error && (
            <p className="mt-6 text-[15px] text-faint">
              The equations and limits for this note are read from the calculation service, which
              cannot be reached right now.
            </p>
          )}

          {model && (
            <div className="mt-8 space-y-7">
              <div>
                <p className="text-[13px] font-semibold text-body">Governing equations</p>
                <ul className="mt-3 space-y-2">
                  {model.equations.map((eq) => (
                    <li
                      key={eq}
                      className="max-w-xl bg-offwhite px-3 py-2 font-mono text-[13px] text-navy"
                    >
                      {eq}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-[13px] font-semibold text-body">Assumptions</p>
                <ul className="mt-2.5 max-w-2xl list-disc space-y-1 pl-5 text-[15px] leading-relaxed text-body">
                  {model.assumptions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-rule pt-5">
                <StatusLabel tone="warn">Not determined by this model</StatusLabel>
                <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-body">
                  {model.not_inferred}
                </p>
              </div>

              <div>
                <p className="text-[13px] font-semibold text-body">
                  Evidence that would be needed to go further
                </p>
                <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-body">
                  {model.evidence_needed}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
