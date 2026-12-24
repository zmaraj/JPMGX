import Link from "next/link";
import { Photograph } from "@/components/Photograph";
import { Schematic } from "@/components/Schematic";
import { Reveal } from "@/components/Reveal";
import { StatusLabel, TextLink } from "@/components/primitives";
import type { Industry } from "@/lib/industries";

/**
 * Industry presentation, directive section 12.
 *
 * Three layouts rather than a repeating card grid: a full-width banner for the lead
 * industry, then alternating image-and-text features, then a compact two-column pair.
 * Where a photograph has not been cleared the slot falls back to the model's
 * schematic (section 10), never to an empty frame.
 */

function schematicFor(industry: Industry) {
  const kind = industry.schematic;
  return kind ? <Schematic kind={kind} aspect="3/2" /> : null;
}

export function IndustryBanner({ industry }: { industry: Industry }) {
  return (
    <Reveal>
      <article className="overflow-hidden rounded-lg border border-rule bg-white">
        <div className="grid lg:grid-cols-[1.25fr_1fr]">
          <div className="order-2 flex flex-col justify-center p-8 lg:order-1 lg:p-12">
            <StatusLabel tone="ok">Available now</StatusLabel>
            <h3 className="serif h-sub mt-4">{industry.name}</h3>
            <p className="measure mt-4 text-[1.0625rem] leading-relaxed text-body">
              {industry.summary}
            </p>
            {industry.questions.length > 0 && (
              <ul className="mt-6 space-y-2 border-t border-rule pt-5">
                {industry.questions.slice(0, 3).map((q) => (
                  <li key={q} className="flex gap-3 text-[15px] leading-relaxed text-body">
                    <span className="mt-2 h-px w-4 shrink-0 bg-brand" aria-hidden />
                    {q}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-7">
              <TextLink href={`/industries/${industry.slug}`}>
                {industry.name} at AGX
              </TextLink>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <Photograph
              id={industry.photographId}
              brief={industry.photographBrief}
              aspect="4/3"
              sizes="(min-width: 1024px) 42vw, 100vw"
              className="!rounded-none h-full"
              fallback={
                <div className="h-full min-h-[14rem] border-b border-rule lg:border-b-0 lg:border-l">
                  {schematicFor(industry)}
                </div>
              }
            />
          </div>
        </div>
      </article>
    </Reveal>
  );
}

export function IndustryFeature({ industry, flip }: { industry: Industry; flip: boolean }) {
  return (
    <Reveal>
      <article
        className={`grid items-center gap-8 lg:gap-14 ${
          flip ? "lg:grid-cols-[1fr_1.1fr]" : "lg:grid-cols-[1.1fr_1fr]"
        }`}
      >
        <div className={flip ? "lg:order-2" : ""}>
          <div className="group overflow-hidden rounded-lg">
            <div className="transition-transform duration-500 group-hover:scale-[1.02]">
              <Photograph
                id={industry.photographId}
                brief={industry.photographBrief}
                aspect={flip ? "4/3" : "3/2"}
                sizes="(min-width: 1024px) 52vw, 100vw"
                fallback={schematicFor(industry)}
              />
            </div>
          </div>
        </div>
        <div className={flip ? "lg:order-1" : ""}>
          <h3 className="serif h-sub">{industry.name}</h3>
          <p className="measure mt-4 text-[1.0625rem] leading-relaxed text-body">
            {industry.summary}
          </p>
          <div className="mt-6">
            <TextLink href={`/industries/${industry.slug}`}>
              {industry.name} at AGX
            </TextLink>
          </div>
        </div>
      </article>
    </Reveal>
  );
}

/** Compact pair for the remaining industries, including any still in development. */
export function IndustryPair({ industries }: { industries: Industry[] }) {
  return (
    <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
      {industries.map((industry) => (
        <Reveal key={industry.slug}>
          <article>
            <Photograph
              id={industry.photographId}
              brief={industry.photographBrief}
              aspect="16/9"
              sizes="(min-width: 768px) 46vw, 100vw"
              fallback={schematicFor(industry)}
            />
            <div className="mt-5 flex items-start justify-between gap-4">
              <h3 className="serif text-[1.375rem] leading-snug">{industry.name}</h3>
              {industry.domainId === null && <StatusLabel tone="faint">In development</StatusLabel>}
            </div>
            <p className="measure mt-3 text-[15px] leading-relaxed text-body">{industry.summary}</p>
            <div className="mt-4">
              {industry.domainId === null ? (
                <Link
                  href="/contact"
                  className="text-[15px] font-medium text-navy underline decoration-brand decoration-2 underline-offset-4"
                >
                  Tell us what you need
                </Link>
              ) : (
                <TextLink href={`/industries/${industry.slug}`}>{industry.name} at AGX</TextLink>
              )}
            </div>
          </article>
        </Reveal>
      ))}
    </div>
  );
}
