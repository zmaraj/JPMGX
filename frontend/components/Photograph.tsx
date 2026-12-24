import Image from "next/image";
import type { ReactNode } from "react";
import { getPhotograph } from "@/lib/assets";

/**
 * A photographic slot.
 *
 * Directive section 10 forbids publishing empty media placeholders and forbids
 * exposing developer messages or registry paths on public pages, while also
 * requiring that photographs be properly licensed. Those pull in opposite
 * directions until a photograph is cleared, so this component resolves them in
 * order:
 *
 *   1. a cleared, licensed photograph is published, lazily and responsively;
 *   2. otherwise the caller's `fallback` is rendered — section 10 sanctions an
 *      authorized technical diagram or a simpler editorial layout for this case;
 *   3. with no fallback, nothing is rendered in production, so a page never shows
 *      an empty frame. The developer brief appears only in development.
 */
export function Photograph({
  id,
  brief,
  fallback,
  aspect = "4/3",
  priority = false,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  className = "",
}: {
  /** Registry id, e.g. "industry-hvac". */
  id: string;
  /** What this slot calls for. Shown only in development. */
  brief: string;
  /** Rendered when no licensed photograph has been cleared for this slot. */
  fallback?: ReactNode;
  aspect?: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  const asset = getPhotograph(id);

  if (asset) {
    return (
      <figure
        className={`relative overflow-hidden rounded-lg bg-pale ${className}`}
        style={{ aspectRatio: aspect }}
      >
        <Image
          src={asset.file}
          alt={
            asset.kind === "illustration" ? `${asset.alt} (illustration)` : asset.alt
          }
          fill
          sizes={sizes}
          priority={priority}
          loading={priority ? undefined : "lazy"}
          className="object-cover"
        />
        {(asset.kind === "illustration" || asset.attribution) && (
          <figcaption className="absolute bottom-0 right-0 flex items-center gap-2 bg-navy/80 px-2 py-1 text-[11px] text-white">
            {/* V3.0 section 4: synthetic imagery is labelled on the page, not only in
                the registry, so it is never mistaken for a photograph of real AGX or
                manufacturer equipment. */}
            {asset.kind === "illustration" && (
              <span className="font-medium uppercase tracking-wide">Illustration</span>
            )}
            {asset.kind === "illustration" && asset.attribution && (
              <span className="opacity-60" aria-hidden>
                ·
              </span>
            )}
            {asset.attribution && <span>{asset.attribution}</span>}
          </figcaption>
        )}
      </figure>
    );
  }

  if (fallback) return <>{fallback}</>;

  // Development only: name the outstanding asset so it can be sourced and cleared.
  if (process.env.NODE_ENV === "development") {
    return (
      <div
        className={`flex flex-col justify-end rounded-lg border border-dashed border-rule-strong bg-pale p-5 ${className}`}
        style={{ aspectRatio: aspect }}
        role="img"
        aria-label={`Photograph not yet supplied: ${brief}`}
      >
        <p className="text-[11px] font-semibold tracking-wide text-steel">
          DEVELOPMENT ONLY · PHOTOGRAPH OUTSTANDING
        </p>
        <p className="measure mt-1.5 text-sm leading-snug text-muted">{brief}</p>
        <p className="mt-2 font-mono text-[11px] text-faint">
          registries/asset_licenses/photographs.json &rarr; {id}
        </p>
      </div>
    );
  }

  return null;
}
