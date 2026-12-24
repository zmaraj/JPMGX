"use client";

import { useEffect, useState } from "react";
import { Demonstration } from "@/components/Demonstration";
import { ButtonLink, StatusLabel, TextLink } from "@/components/primitives";
import { api, type ModelInfo } from "@/lib/api";
import { describeRange } from "@/lib/format";

/**
 * The JPMGX product showcase, directive section 11.
 *
 * Section 11 asks for "an authentic screenshot of the application or a working
 * embedded product demonstration". Screen capture is not available here, so this is
 * the second option: the running application, embedded. The value of the product
 * leads; the model contract and its limits sit behind an expandable technical
 * section rather than fronting the introduction.
 */

const HIGHLIGHTS = [
  {
    title: "Describe the problem",
    body: "Type the situation in plain language or attach a document. JPMGX proposes the calculation that applies and the values it read from your description.",
  },
  {
    title: "Confirm and compute",
    body: "You check the values before anything runs. Tested software performs the calculation, and the same inputs always return the same result.",
  },
  {
    title: "Review and decide",
    body: "Results arrive with their consistency checks, equations and assumptions, ready for a qualified person to approve, revise or reject.",
  },
];

export function ProductShowcase() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <div className="grid gap-10 lg:grid-cols-[1fr_1.35fr] lg:items-start lg:gap-14">
        <div>
          <ul className="space-y-7">
            {HIGHLIGHTS.map((item, i) => (
              <li key={item.title} className="flex gap-4">
                <span className="num mt-1 shrink-0 text-[13px] font-semibold text-steel">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="text-[1.0625rem] font-semibold text-navy">{item.title}</h3>
                  <p className="measure mt-1.5 text-[15px] leading-relaxed text-body">{item.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-9 flex flex-wrap items-center gap-5">
            <ButtonLink href="/jpmgx" className="group" withArrow>
              Launch JPMGX
            </ButtonLink>
            <TextLink href="/platform">Explore the platform</TextLink>
          </div>
        </div>

        {/* The running application, not a picture of it. */}
        <div>
          <Demonstration />
          <p className="mt-3 text-[13px] text-muted">
            This panel is the live application. Moving a control sends the values to the
            calculation service and shows what it returns.
          </p>
        </div>
      </div>

      <div className="mt-10 border-t border-rule pt-6">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="product-technical"
          className="flex min-h-[44px] items-center gap-2 text-[15px] font-medium text-navy"
        >
          <span className="border-b-2 border-brand pb-0.5">
            {open ? "Hide the technical specification" : "See the technical specification"}
          </span>
          <svg
            width="12"
            height="8"
            viewBox="0 0 14 9"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
            className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          >
            <path d="M1 1.5l6 6 6-6" />
          </svg>
        </button>
        {open && (
          <div id="product-technical" className="mt-6">
            <ModelContract />
          </div>
        )}
      </div>
    </div>
  );
}

/** A real model's published contract, read from the running service at request time. */
function ModelContract() {
  const [model, setModel] = useState<ModelInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .model("cycling_v1")
      .then((m) => !cancelled && setModel(m))
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "The calculation service is unavailable.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="rounded-lg border border-rule bg-pale p-6">
        <StatusLabel tone="faint">Service unavailable</StatusLabel>
        <p className="mt-2 text-[14px] text-muted">{error}</p>
      </div>
    );
  }
  if (!model) {
    return <p className="text-[14px] text-faint">Reading the model specification&hellip;</p>;
  }

  return (
    <div className="rounded-lg border border-rule bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-5 py-3">
        <p className="font-mono text-[12px] text-faint">GET /models/{model.id}</p>
        <StatusLabel tone="ok">Live from the calculation service</StatusLabel>
      </div>
      <div className="grid gap-8 p-5 lg:grid-cols-2">
        <div>
          <p className="text-[13px] font-semibold text-steel">Declared inputs</p>
          <table className="mt-3 w-full text-[13px]">
            <tbody>
              {model.inputs.map((input) => (
                <tr key={input.key} className="border-b border-rule last:border-b-0">
                  <td className="py-2 pr-3 text-body">{input.label}</td>
                  <td className="num py-2 text-right text-muted">{describeRange(input)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-5 text-[13px] font-semibold text-steel">Governing equations</p>
          <ul className="mt-2 space-y-1.5">
            {model.equations.map((eq) => (
              <li key={eq} className="rounded bg-pale px-3 py-1.5 font-mono text-[12px] text-navy">
                {eq}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-[13px] font-semibold text-steel">Assumptions</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-muted">
            {model.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <p className="mt-5 text-[13px] font-semibold text-steel">Outside this model&rsquo;s scope</p>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">{model.not_inferred}</p>
          <p className="num mt-5 text-[12px] text-faint">
            Version {model.version} · {model.inputs.length} inputs · {model.outputs.length} outputs
          </p>
        </div>
      </div>
    </div>
  );
}
