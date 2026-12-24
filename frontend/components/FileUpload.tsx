"use client";

import { useId, useRef, useState } from "react";
import { StatusLabel } from "@/components/primitives";
import { fmtBytes } from "@/lib/format";

/**
 * Supporting-file upload, directive V3.0 section 12.
 *
 * Drag and drop plus ordinary selection, with mobile camera capture offered as a
 * separate control rather than being conflated with document selection. Files beyond
 * the limit are reported, never silently discarded.
 */
export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 20 * 1024 * 1024;

const ACCEPT = ".txt,.csv,.json,.md,.pdf,image/*";

export function FileUpload({
  files,
  onChange,
  privacyNote,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  /** Describes what the backend actually does with the contents. */
  privacyNote: string;
}) {
  const baseId = useId();
  const pickRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [rejected, setRejected] = useState<string[]>([]);

  function accept(incoming: File[]) {
    const problems: string[] = [];
    const room = MAX_FILES - files.length;

    const tooBig = incoming.filter((f) => f.size > MAX_FILE_BYTES);
    for (const f of tooBig) {
      problems.push(`${f.name} is ${fmtBytes(f.size)}, over the ${MAX_FILE_BYTES / 1024 / 1024} MB limit.`);
    }

    const sized = incoming.filter((f) => f.size <= MAX_FILE_BYTES);
    const kept = sized.slice(0, Math.max(0, room));
    const overflow = sized.slice(Math.max(0, room));
    if (overflow.length) {
      problems.push(
        `${overflow.map((f) => f.name).join(", ")} ${overflow.length === 1 ? "was" : "were"} not added: ` +
          `a request takes at most ${MAX_FILES} files.`,
      );
    }

    setRejected(problems);
    if (kept.length) onChange([...files, ...kept]);
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          accept(Array.from(e.dataTransfer.files));
        }}
        className={`rounded-lg border border-dashed p-6 text-center transition-colors ${
          dragging ? "border-navy bg-pale" : "border-rule-strong bg-white"
        }`}
      >
        <p className="text-[15px] font-medium text-navy">Add supporting files</p>
        <p className="mx-auto mt-1.5 max-w-md text-[14px] text-body">
          Drag them here, or choose them below. Photographs, PDFs, technical
          specifications and CSV measurement files.
        </p>

        <input
          ref={pickRef}
          id={`${baseId}-files`}
          type="file"
          multiple
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => {
            accept(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <input
          ref={cameraRef}
          id={`${baseId}-camera`}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            accept(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => pickRef.current?.click()}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-rule-strong bg-white px-5 text-[14px] font-medium text-navy transition-colors hover:border-navy hover:bg-pale"
          >
            Choose files
          </button>
          {/* Camera capture is a separate action, per section 12. */}
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-rule-strong bg-white px-5 text-[14px] font-medium text-navy transition-colors hover:border-navy hover:bg-pale sm:hidden"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <path d="M3 8h3.5L8 6h8l1.5 2H21v11H3z" />
              <circle cx="12" cy="13.5" r="3.5" />
            </svg>
            Take a photo
          </button>
        </div>

        <p className="mt-3 text-[12px] text-faint">
          Up to {MAX_FILES} files, {MAX_FILE_BYTES / 1024 / 1024} MB each.
        </p>
      </div>

      {rejected.length > 0 && (
        <div className="mt-3 rounded-lg border-l-2 border-warn bg-[#faf4e6] px-4 py-3">
          <StatusLabel tone="warn">Some files were not added</StatusLabel>
          <ul className="mt-1.5 space-y-1 text-[13px] text-warn">
            {rejected.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      {files.length > 0 && (
        <ul className="mt-4 divide-y divide-rule rounded-lg border border-rule">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="min-w-0 text-[14px]">
                <span className="block truncate text-navy">{f.name}</span>
                <span className="num block text-[12px] text-faint">{fmtBytes(f.size)}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  onChange(files.filter((_, j) => j !== i));
                  setRejected([]);
                }}
                className="shrink-0 rounded-md px-2 py-1 text-[13px] text-muted transition-colors hover:bg-pale hover:text-navy"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-3 text-[12px] leading-relaxed text-faint">{privacyNote}</p>
    </div>
  );
}
