"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { FileUpload } from "@/components/FileUpload";
import { IndustrySelect } from "@/components/IndustrySelect";
import { Button, StatusLabel } from "@/components/primitives";
import { api, type Domain, type Health } from "@/lib/api";
import { EXAMPLES } from "@/lib/examples";
import {
  CATALOGUE_VERSION,
  getCatalogueIndustry,
  hasQualifiedModel,
  INDUSTRY_CATALOGUE,
} from "@/lib/industryCatalogue";

/** Mirrors the backend's MAX_TEXT_CHARS (backend/agx/pipeline/limits.py). */
const MAX_TEXT_CHARS = 5_000;

/**
 * Requested outputs, directive V3.0 section 10 part 5. `available` reflects what the
 * platform can actually produce today; anything else is labelled accurately rather
 * than offered as though it were implemented.
 */
const OUTPUTS: { id: string; label: string; available: boolean }[] = [
  { id: "mathematical_analysis", label: "Mathematical analysis", available: true },
  { id: "engineering_diagnostics", label: "Engineering diagnostics", available: true },
  { id: "technical_report", label: "Technical report", available: true },
  { id: "simulation", label: "Simulation", available: false },
  { id: "performance_optimization", label: "Performance optimization", available: false },
  { id: "interactive_visualization", label: "Interactive visualization", available: false },
  { id: "independent_verification", label: "Independent verification", available: false },
];

/** Section 13: these states must stay distinguishable from one another. */
type ServiceState =
  | { kind: "loading" }
  | { kind: "ready"; domains: Domain[] }
  | { kind: "unavailable"; message: string };

function Section({
  index,
  title,
  note,
  children,
}: {
  index: number;
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-rule pt-8">
      <div className="flex items-baseline gap-3">
        <span className="num text-[13px] font-semibold text-steel">
          {String(index).padStart(2, "0")}
        </span>
        <h2 className="text-[1.0625rem] font-semibold text-navy">{title}</h2>
      </div>
      {note && <p className="mt-1.5 pl-8 text-[14px] leading-relaxed text-body">{note}</p>}
      <div className="mt-5 pl-0 sm:pl-8">{children}</div>
    </section>
  );
}

export default function Start() {
  return (
    <Suspense fallback={null}>
      <StartForm />
    </Suspense>
  );
}

function StartForm() {
  const router = useRouter();
  const exampleId = useSearchParams().get("example");

  const [service, setService] = useState<ServiceState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [health, setHealth] = useState<Health | null>(null);

  const [industryId, setIndustryId] = useState<string | null>(null);
  const [equipment, setEquipment] = useState("");
  const [modelId, setModelId] = useState<string | null>(null);
  const [text, setText] = useState(() => EXAMPLES.find((e) => e.id === exampleId)?.text ?? "");
  const [technicalInfo, setTechnicalInfo] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [outputs, setOutputs] = useState<string[]>(["mathematical_analysis"]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appliedExample, setAppliedExample] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .health()
      .then((h) => !cancelled && setHealth(h))
      .catch(() => !cancelled && setHealth(null));
    return () => {
      cancelled = true;
    };
  }, []);

  // Section 13: a failed request is an outage, not "no models available".
  useEffect(() => {
    let cancelled = false;
    api
      .domains()
      .then((domains) => !cancelled && setService({ kind: "ready", domains }))
      .catch((err: unknown) => {
        if (cancelled) return;
        setService({
          kind: "unavailable",
          message:
            err instanceof Error ? err.message : "The calculation service could not be reached.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const industry = industryId ? getCatalogueIndustry(industryId) : undefined;
  const qualified = hasQualifiedModel(industry);

  // Arriving from an example link: preselect the industry that owns that model.
  if (exampleId && appliedExample !== exampleId) {
    setAppliedExample(exampleId);
    const owner = INDUSTRY_CATALOGUE.find((i) =>
      i.domainIds.some((d) => EXAMPLES.some((e) => e.id === exampleId && domainOwns(d, exampleId))),
    );
    if (owner) setIndustryId(owner.id);
    setModelId(exampleId);
  }

  /** Models offered for the chosen industry, from the live registry. */
  const availableModels = useMemo(() => {
    if (service.kind !== "ready" || !industry) return [];
    return service.domains
      .filter((d) => industry.domainIds.includes(d.id))
      .flatMap((d) => d.models);
  }, [service, industry]);

  const examplesInScope = useMemo(
    () => EXAMPLES.filter((e) => availableModels.some((m) => m.id === e.id)),
    [availableModels],
  );

  function chooseIndustry(id: string | null) {
    setIndustryId(id);
    setEquipment("");
    setModelId(null);
    setError(null);
  }

  function toggleOutput(id: string) {
    setOutputs((cur) => (cur.includes(id) ? cur.filter((o) => o !== id) : [...cur, id]));
  }

  const canSubmit = Boolean(industryId) && Boolean(text.trim());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!industry) {
      setError("Choose an industry so the request can be routed correctly.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      if (qualified) {
        // The computational domain comes from the industry's mapping, never from the
        // intake identifier itself (V3.0 section 14).
        const domainId =
          availableModels.length && modelId
            ? (service.kind === "ready"
                ? service.domains.find((d) => d.models.some((m) => m.id === modelId))?.id
                : undefined) ?? null
            : industry.domainIds.length === 1
              ? industry.domainIds[0]
              : null;
        const run = await api.analyze(text, files, domainId, modelId);
        router.push(`/jpmgx/runs/${run.id}`);
      } else {
        const record = await api.createCustomRequest({
          industry_id: industry.id,
          industry_name: industry.name,
          catalogue_version: CATALOGUE_VERSION,
          problem_text: text,
          equipment,
          technical_info: technicalInfo,
          requested_outputs: outputs,
        });
        router.push(`/jpmgx/requests/${record.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  const photoNote =
    health?.reads_images === "ai"
      ? "An AI reads attached photographs. File contents are read to extract the values they state and are then discarded; only the name, type, size and a SHA-256 fingerprint are kept."
      : health?.reads_images === "ocr"
        ? "Text in photographs is read automatically, so please check it. File contents are read to extract the values they state and are then discarded; only the name, type, size and a SHA-256 fingerprint are kept."
        : "Photographs cannot be read automatically on this installation, so describe what they show as well. File contents are read to extract the values they state and are then discarded; only the name, type, size and a SHA-256 fingerprint are kept.";

  return (
    <div className="mx-auto max-w-3xl px-6 pb-20 pt-12 lg:pt-16">
      <p className="text-[13px] font-semibold text-steel">New request</p>
      <h1 className="serif mt-2 text-[clamp(1.875rem,3.4vw,2.5rem)] leading-[1.1]">
        Tell us about your problem
      </h1>
      <p className="measure mt-4 text-[1.0625rem] leading-relaxed text-body">
        Start with your industry. We will route the request to a qualified calculation where one
        exists, and to a custom engineering assessment where one does not.
      </p>

      {/* Section 13: service status, stated plainly, with a retry. */}
      {service.kind === "unavailable" && (
        <div className="mt-8 rounded-lg border border-rule bg-pale p-5">
          <StatusLabel tone="bad">Calculation service unavailable</StatusLabel>
          <p className="mt-2 text-[14px] leading-relaxed text-body">
            {service.message} You can still choose an industry and describe the problem; the
            industry catalogue does not depend on the service.
          </p>
          <Button
            variant="secondary"
            className="mt-3 px-4 text-[14px]"
            onClick={() => {
              setService({ kind: "loading" });
              setAttempt((a) => a + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}

      <form onSubmit={submit} className="mt-10 space-y-8">
        <Section
          index={1}
          title="Industry"
          note="Search by what you work in. Industries without a qualified model route to a custom engineering assessment."
        >
          <IndustrySelect value={industryId} onChange={chooseIndustry} />
          {industry && !qualified && (
            <div className="mt-4 rounded-lg border-l-2 border-brand bg-pale px-4 py-3">
              <p className="text-[14px] leading-relaxed text-navy">
                This request requires a custom engineering assessment. Provide the available
                technical information so the appropriate mathematical approach can be evaluated.
              </p>
            </div>
          )}
        </Section>

        <Section
          index={2}
          title="Equipment"
          note={
            qualified
              ? "Choose the equipment so the right calculation is used."
              : "Name the equipment or process involved, if that applies."
          }
        >
          {industry?.equipment?.length ? (
            <label className="block">
              <span className="text-[14px] font-medium text-navy">Equipment category</span>
              <select
                className="mt-2"
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
              >
                <option value="">Not specified</option>
                {industry.equipment.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="block">
              <span className="text-[14px] font-medium text-navy">
                Equipment or process <span className="font-normal text-faint">(optional)</span>
              </span>
              <input
                type="text"
                className="mt-2"
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                placeholder="For example: transfer beam, heat exchanger, inverter"
              />
            </label>
          )}

          {qualified && availableModels.length > 0 && (
            <label className="mt-5 block">
              <span className="text-[14px] font-medium text-navy">Calculation</span>
              <select
                className="mt-2"
                value={modelId ?? ""}
                onChange={(e) => setModelId(e.target.value || null)}
              >
                <option value="">Choose automatically from the description</option>
                {availableModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          {qualified && service.kind === "loading" && (
            <p className="mt-4 text-[14px] text-faint">Reading the model registry&hellip;</p>
          )}
          {qualified && service.kind === "ready" && availableModels.length === 0 && (
            <p className="mt-4 text-[14px] text-body">
              No calculation is registered for this industry yet. It will be captured for custom
              assessment.
            </p>
          )}
        </Section>

        <Section index={3} title="Describe the problem">
          <label htmlFor="problem" className="sr-only">
            Problem description
          </label>
          <textarea
            id="problem"
            rows={7}
            value={text}
            maxLength={MAX_TEXT_CHARS}
            onChange={(e) => setText(e.target.value)}
            placeholder="What is happening, what have you measured, and what do you need to know?"
            className="resize-y"
          />
          <div className="num mt-1.5 text-right text-[12px] text-faint">
            {text.length.toLocaleString()} / {MAX_TEXT_CHARS.toLocaleString()}
          </div>

          {examplesInScope.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {examplesInScope.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setText(e.text)}
                  className="inline-flex min-h-[44px] items-center rounded-lg border border-rule-strong px-4 text-[14px] font-medium text-navy transition-colors hover:border-navy hover:bg-pale"
                >
                  Try the {e.short} example
                </button>
              ))}
            </div>
          )}
        </Section>

        <Section
          index={4}
          title="Supporting information"
          note="Photographs, drawings, specifications and measurement files, if you have them."
        >
          <FileUpload files={files} onChange={setFiles} privacyNote={photoNote} />
          {!qualified && (
            <label className="mt-5 block">
              <span className="text-[14px] font-medium text-navy">
                Technical information available{" "}
                <span className="font-normal text-faint">(optional)</span>
              </span>
              <textarea
                rows={4}
                className="mt-2 resize-y"
                value={technicalInfo}
                maxLength={MAX_TEXT_CHARS}
                onChange={(e) => setTechnicalInfo(e.target.value)}
                placeholder="Dimensions, ratings, measurements, standards, or anything already known."
              />
            </label>
          )}
        </Section>

        <Section
          index={5}
          title="Requested output"
          note="Outputs not yet implemented are marked. Selecting one records the requirement; it does not produce the output."
        >
          <ul className="grid gap-2 sm:grid-cols-2">
            {OUTPUTS.map((o) => (
              <li key={o.id}>
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-rule px-4 py-3 transition-colors hover:bg-pale">
                  <input
                    type="checkbox"
                    checked={outputs.includes(o.id)}
                    onChange={() => toggleOutput(o.id)}
                    className="mt-0.5 h-4 w-4 min-h-0 w-auto shrink-0 rounded border-rule-strong accent-[#8097bc]"
                    style={{ width: "1rem", height: "1rem", minHeight: 0 }}
                  />
                  <span className="text-[14px] leading-snug">
                    <span className="block text-navy">{o.label}</span>
                    {!o.available && (
                      <span className="mt-0.5 block text-[12px] text-faint">Not built yet</span>
                    )}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </Section>

        <Section index={6} title="Review and submit">
          <dl className="divide-y divide-rule rounded-lg border border-rule text-[14px]">
            {[
              ["Industry", industry?.name ?? "Not chosen"],
              ["Equipment", equipment || "Not specified"],
              [
                "Routing",
                industry
                  ? qualified
                    ? "A qualified calculation will be run"
                    : "Custom engineering assessment"
                  : "Choose an industry",
              ],
              ["Problem", text.trim() ? `${text.trim().slice(0, 90)}${text.length > 90 ? "…" : ""}` : "Not described"],
              ["Files", files.length ? `${files.length} attached` : "None"],
              [
                "Requested outputs",
                outputs.length
                  ? OUTPUTS.filter((o) => outputs.includes(o.id)).map((o) => o.label).join(", ")
                  : "None selected",
              ],
            ].map(([term, value]) => (
              <div key={term} className="flex flex-wrap gap-x-4 px-4 py-2.5">
                <dt className="w-40 shrink-0 text-muted">{term}</dt>
                <dd className="min-w-0 flex-1 text-navy">{value}</dd>
              </div>
            ))}
          </dl>

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-lg border-l-2 border-bad bg-[#fbf1f0] px-4 py-3 text-[14px] text-bad"
            >
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Button type="submit" disabled={busy || !canSubmit}>
              {busy
                ? "Submitting…"
                : qualified
                  ? "Continue to the calculation"
                  : "Submit engineering request"}
            </Button>
            <span className="text-[14px] text-faint">
              {qualified
                ? "You will confirm the values before anything is calculated."
                : "This records the request for assessment. No calculation is performed."}
            </span>
          </div>
        </Section>
      </form>
    </div>
  );
}

/** True when `modelId` belongs to `domainId`, used only for example preselection. */
function domainOwns(domainId: string, modelId: string): boolean {
  const map: Record<string, string[]> = {
    hvac: ["cycling_v1", "cooling_cop_v1"],
    power: ["ideal_capacitor_endpoint_v1"],
    aerospace: ["drone_hover_v1"],
    surveillance: ["radio_horizon_v1"],
    fluids: ["pump_affinity_v1"],
  };
  return (map[domainId] ?? []).includes(modelId);
}
