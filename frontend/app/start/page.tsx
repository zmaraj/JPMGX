"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, type Domain, type Health } from "@/lib/api";
import { fmtBytes } from "@/lib/format";
import { EXAMPLES } from "@/lib/examples";

/** Mirrors the backend's MAX_TEXT_CHARS (backend/agx/pipeline/limits.py). */
const MAX_TEXT_CHARS = 5_000;

function readsNote(h: Health | null): string {
  if (!h) return "We only use it to read what it shows. Nothing is stored beyond the file name and a fingerprint.";
  const photo =
    h.reads_images === "ai"
      ? "A person on our side never looks at it; an AI reads it for you."
      : h.reads_images === "ocr"
        ? "Any text in it is read automatically, so please double-check it."
        : "We can't read photos automatically yet, so add a line describing what it shows.";
  return `${photo} We only use it to read what it shows. Nothing is stored beyond the file name and a fingerprint.`;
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

  const [domains, setDomains] = useState<Domain[] | null>(null);
  const [domainId, setDomainId] = useState<string | null>(null);
  const [modelId, setModelId] = useState<string | null>(null);
  const [showGuided, setShowGuided] = useState(false);
  const [text, setText] = useState(() => EXAMPLES.find((e) => e.id === exampleId)?.text ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  const [appliedExampleFor, setAppliedExampleFor] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => setHealth(null));
  }, []);

  useEffect(() => {
    api.domains().then(setDomains).catch(() => setDomains([]));
  }, []);

  // Arriving from a homepage example: pre-select the matching industry and equipment too.
  // Adjusts state in response to `domains` arriving, so it runs during render, not an effect
  // (https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes).
  if (domains && exampleId && appliedExampleFor !== exampleId) {
    setAppliedExampleFor(exampleId);
    const match = domains.find((d) => d.models.some((m) => m.id === exampleId));
    if (match) {
      setDomainId(match.id);
      setModelId(exampleId);
    }
  }

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [error]);

  const sector = domains?.find((d) => d.id === domainId) ?? null;
  const equipment = sector?.models.find((m) => m.id === modelId) ?? null;

  const defaultExample = useMemo(() => {
    if (equipment) return EXAMPLES.find((e) => e.id === equipment.id) ?? null;
    if (sector) return EXAMPLES.find((e) => sector.models.some((m) => m.id === e.id)) ?? null;
    return EXAMPLES.find((e) => e.id === "cycling_v1") ?? EXAMPLES[0] ?? null;
  }, [sector, equipment]);

  const examplesInScope = sector ? EXAMPLES.filter((e) => sector.models.some((m) => m.id === e.id)) : EXAMPLES;

  const canSubmit = Boolean(text.trim() || files.length > 0 || modelId);

  function chooseSector(id: string) {
    setDomainId(id || null);
    setModelId(null); // equipment belonged to the old sector; have them pick it again
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const run = await api.analyze(text, files, domainId, modelId);
      router.push(`/runs/${run.id}`);
    } catch (err) {
      setError({ message: err instanceof Error ? err.message : "Something went wrong." });
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 pb-16 pt-16">
      <p className="text-sm font-medium text-amber-deep">New request</p>
      <h1 className="mt-3 font-display text-[32px] font-semibold tracking-tight text-ink">Tell us about your problem</h1>
      <p className="mt-4 text-[17px] text-muted">
        Type it in your own words, or add a photo. If you&rsquo;re not sure what to write, try an
        example below.
      </p>

      <form onSubmit={submit} className="mt-10">
        <label htmlFor="problem" className="text-sm font-medium text-ink">What&rsquo;s going on?</label>
        <textarea
          id="problem"
          rows={6}
          value={text}
          maxLength={MAX_TEXT_CHARS}
          onChange={(e) => setText(e.target.value)}
          placeholder="For example: our DC bus capacitor bank of 20 mF dropped from 800 V to 744 V in 8 ms."
          className="mt-2 resize-y bg-sky-deep placeholder:text-muted"
        />
        <div className="mt-1.5 text-right text-xs text-faint">
          {text.length.toLocaleString()} / {MAX_TEXT_CHARS.toLocaleString()}
        </div>

        {defaultExample && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setText(defaultExample.text)}
              className="rounded-full border border-[#d5dbe5] px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink"
            >
              Try the {defaultExample.short} example
            </button>
            {examplesInScope.length > 1 &&
              examplesInScope
                .filter((e) => e.id !== defaultExample.id)
                .map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => setText(e.text)}
                    className="rounded-full border border-[#d5dbe5] px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ink"
                  >
                    {e.short}
                  </button>
                ))}
          </div>
        )}

        {/* Photo upload */}
        <div className="mt-6">
          <input
            ref={input}
            type="file"
            multiple
            accept=".txt,.csv,.json,.md,.pdf,image/*"
            capture="environment"
            className="sr-only"
            id="files"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 5))}
          />
          <label
            htmlFor="files"
            className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-[#d5dbe5] px-4 py-3.5 text-sm font-medium text-ink transition-colors hover:border-accent"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-base leading-none text-white">+</span>
            Add a photo
            <span className="ml-auto text-xs font-normal text-faint">
              {files.length === 0 ? "No file chosen" : `${files.length} chosen`}
            </span>
          </label>
          {files.length > 0 && (
            <ul className="mt-3 divide-y divide-line text-sm">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center justify-between py-2">
                  <span className="text-ink">{f.name} <span className="text-faint">· {fmtBytes(f.size)}</span></span>
                  <button
                    type="button"
                    className="text-muted hover:text-ink"
                    onClick={() => setFiles(files.filter((_, j) => j !== i))}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-faint">{readsNote(health)}</p>
        </div>

        {/* Guided industry options, tucked away by default */}
        <div className="mt-6 border-t border-line pt-6">
          {!showGuided ? (
            <button
              type="button"
              onClick={() => setShowGuided(true)}
              className="text-sm font-medium text-accent hover:underline"
            >
              Not sure what kind of problem this is? Choose your industry
            </button>
          ) : (
            <div>
              <p className="text-sm font-medium text-ink">Choose your industry</p>
              <p className="mt-1 text-sm text-muted">This just helps us pick the right calculation. It&rsquo;s optional.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="sector" className="text-sm font-medium text-ink">Industry</label>
                  <select id="sector" value={domainId ?? ""} onChange={(e) => chooseSector(e.target.value)} className="mt-2">
                    <option value="">Not sure</option>
                    {domains?.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="equipment" className="text-sm font-medium text-ink">Equipment</label>
                  <select
                    id="equipment"
                    value={modelId ?? ""}
                    disabled={!sector}
                    onChange={(e) => setModelId(e.target.value || null)}
                    className="mt-2 disabled:cursor-not-allowed disabled:bg-wash disabled:text-faint"
                  >
                    <option value="">{sector ? "Not sure" : "Choose an industry first"}</option>
                    {sector?.models.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {error && (
          <p ref={errorRef} role="alert" className="mt-6 rounded-xl border-l-2 border-bad bg-[#fbf1f0] px-4 py-3 text-sm text-bad">
            {error.message}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={busy || !canSubmit}
            className="rounded-full bg-accent px-7 py-3 text-[15px] font-medium text-white transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:bg-[#aab3c2]"
          >
            {busy ? "One moment…" : "Get my results"}
          </button>
          <span className="text-sm text-faint">Nothing is calculated until you click this.</span>
        </div>
      </form>
    </div>
  );
}
