import Link from "next/link";
import { HeroMedia } from "@/components/HeroMedia";
import { IndustryBanner, IndustryFeature, IndustryPair } from "@/components/IndustryShowcase";
import { Photograph } from "@/components/Photograph";
import { ProductShowcase } from "@/components/ProductShowcase";
import { Reveal } from "@/components/Reveal";
import { Schematic } from "@/components/Schematic";
import {
  ButtonLink,
  Container,
  Kicker,
  SectionHeading,
  TextLink,
} from "@/components/primitives";
import { INDUSTRIES } from "@/lib/industries";
import { RESEARCH_NOTES } from "@/lib/research";

/**
 * Corporate homepage.
 *
 * Section sequence follows directive section 14, consolidated from eight blocks to
 * seven: the interactive HVAC demonstration lives inside the JPMGX showcase rather
 * than repeating as its own section, because section 11 requires the showcase itself
 * to be a working embedded demonstration. That keeps the page to the shorter scroll
 * section 14 asks for without dropping anything.
 */

const TRUST = [
  {
    title: "Transparent mathematics",
    body: "Every result is published with the equations that produced it and the assumptions it depends on, so the working can be followed rather than taken on trust.",
  },
  {
    title: "Deterministic computation",
    body: "Calculations are performed by tested software, not by a language model. Identical inputs return an identical result, every time.",
  },
  {
    title: "Consistency checks before you see it",
    body: "Each result is recomputed by a separate algebraic route and measured against physical limits. These are internal consistency checks, and a result that fails one cannot be approved.",
  },
  {
    title: "Human authorization",
    body: "Nothing is final until a qualified person approves it. The inputs, the result, the checks and the decision are kept together on the record.",
  },
];

export default function HomePage() {
  const available = INDUSTRIES.filter((i) => i.domainId !== null);
  const [lead, second, third, ...rest] = available;
  const remaining = [...rest, ...INDUSTRIES.filter((i) => i.domainId === null)];
  const notes = RESEARCH_NOTES.slice(0, 3);

  return (
    <>
      {/* 1 — Hero */}
      <HeroMedia overlayLabel="Engineering operations">
        <Container>
          <div className="max-w-4xl">
            <h1 className="serif h-hero !text-white">Complex problems. Clear solutions.</h1>
            <p className="measure-wide mt-7 text-[1.125rem] leading-relaxed text-on-navy lg:text-[1.3125rem]">
              Computational intelligence for engineering, science and the physical world.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <ButtonLink href="/platform" variant="onDark" className="group" withArrow>
                Explore the platform
              </ButtonLink>
              <ButtonLink href="#jpmgx" variant="onDarkOutline">
                See it in action
              </ButtonLink>
            </div>
          </div>
        </Container>
      </HeroMedia>

      {/* 2 — What AGX does */}
      <section className="border-b border-rule">
        <Container className="py-20 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-20">
            <Reveal>
              <Kicker>What AGX does</Kicker>
              <h2 className="serif h-section mt-4">From complex systems to better decisions.</h2>
              <div className="measure mt-6 space-y-5 text-[1.0625rem] leading-relaxed text-body lg:text-[1.1875rem]">
                <p>
                  AGX Technologies brings mathematics, engineering and computational intelligence
                  together to solve real-world challenges.
                </p>
                <p>
                  Through JPMGX, we transform complex technical problems into actionable insights
                  using mathematical modeling, tested software and engineering analysis.
                </p>
                <p>
                  Every result is supported by transparent equations, documented assumptions and
                  clear verification criteria &mdash; giving you a stronger foundation for informed
                  decisions.
                </p>
              </div>
              <div className="mt-8">
                <TextLink href="/platform">Discover our approach</TextLink>
              </div>
            </Reveal>
            <Reveal delay={100}>
              <Photograph
                id="what-we-do"
                brief="Engineer working with real instrumentation or equipment in a plant or laboratory, human-centred, mid-distance."
                aspect="4/3"
                sizes="(min-width: 1024px) 50vw, 100vw"
                fallback={<Schematic kind="process" aspect="4/3" />}
              />
            </Reveal>
          </div>
        </Container>
      </section>

      {/* 3 — JPMGX product showcase, with the live demonstration */}
      <section id="jpmgx" className="scroll-mt-20 border-b border-rule bg-offwhite">
        <Container className="py-20 lg:py-28">
          <Reveal>
            <SectionHeading
              kicker="The platform"
              title="Meet JPMGX."
              lede="JPMGX is the computational platform behind AGX Technologies. Submit a problem, confirm the values, run the calculation, and review the result with its record. The panel below is the running application."
            />
          </Reveal>
          <Reveal delay={120} className="mt-14">
            <ProductShowcase />
          </Reveal>
        </Container>
      </section>

      {/* 4 — Industries */}
      <section className="border-b border-rule">
        <Container className="py-20 lg:py-28">
          <Reveal>
            <SectionHeading
              kicker="Industries"
              title="Built for the real world."
              lede="AGX works where a tested calculation exists for the question being asked. These are the areas it covers today."
            />
          </Reveal>

          <div className="mt-14 space-y-16 lg:space-y-24">
            {lead && <IndustryBanner industry={lead} />}
            {second && <IndustryFeature industry={second} flip={false} />}
            {third && <IndustryFeature industry={third} flip />}
            {remaining.length > 0 && <IndustryPair industries={remaining} />}
          </div>

          <Reveal className="mt-16 border-t border-rule pt-8">
            <TextLink href="/industries">All industries</TextLink>
          </Reveal>
        </Container>
      </section>

      {/* 5 — Research and insights */}
      <section className="border-b border-rule">
        <Container className="py-20 lg:py-28">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <SectionHeading
                kicker="Research and insights"
                title="Method notes."
                lede="Each calculation AGX publishes carries a note on the mathematics behind it, written against the software that implements it."
              />
              <TextLink href="/research">All method notes</TextLink>
            </div>
          </Reveal>
          <div className="mt-12 grid gap-px overflow-hidden rounded-lg border border-rule bg-rule md:grid-cols-3">
            {notes.map((note, i) => (
              <Reveal key={note.slug} delay={i * 80}>
                <Link
                  href={`/research#${note.slug}`}
                  className="flex h-full flex-col bg-white p-7 transition-colors hover:bg-pale"
                >
                  <p className="text-[13px] text-steel">{note.area}</p>
                  <h3 className="serif mt-2 text-[1.3125rem] leading-snug">{note.title}</h3>
                  <p className="mt-3 flex-1 text-[15px] leading-relaxed text-body">{note.summary}</p>
                  <p className="num mt-5 text-[13px] text-faint">Model version {note.version}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {/* 6 — Verification and trust */}
      <section className="border-b border-rule bg-navy">
        <Container className="py-20 lg:py-28">
          <Reveal>
            <SectionHeading
              onDark
              kicker="Verification and trust"
              title="An answer you can check is worth more than an answer you must believe."
            />
          </Reveal>
          <div className="mt-14 grid gap-x-14 gap-y-10 md:grid-cols-2">
            {TRUST.map((item, i) => (
              <Reveal key={item.title} delay={i * 70}>
                <div className="border-t border-on-navy-rule pt-5">
                  <h3 className="text-[1.0625rem] font-semibold text-white">{item.title}</h3>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-on-navy-muted">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-12 border-t border-on-navy-rule pt-6">
            <p className="measure-wide text-[14px] leading-relaxed text-on-navy-muted">
              Detailed model limitations, security posture and data handling are documented in full
              on the{" "}
              <Link href="/platform#capabilities" className="text-white underline decoration-brand decoration-2 underline-offset-4">
                platform status
              </Link>{" "}
              and{" "}
              <Link href="/legal/security" className="text-white underline decoration-brand decoration-2 underline-offset-4">
                security
              </Link>{" "}
              pages.
            </p>
          </Reveal>
        </Container>
      </section>

      {/* 7 — Contact */}
      <section>
        <Container className="py-20 lg:py-28">
          <Reveal>
            <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-20">
              <div>
                <h2 className="serif h-section">Bring us your next engineering challenge.</h2>
                <p className="measure mt-6 text-[1.0625rem] leading-relaxed text-body lg:text-[1.1875rem]">
                  Describe the problem and we will tell you where the mathematics can take it.
                </p>
                <div className="mt-8">
                  <ButtonLink href="/jpmgx/start" className="group" withArrow>
                    Submit a problem
                  </ButtonLink>
                </div>
              </div>
              <div className="divide-y divide-rule overflow-hidden rounded-lg border border-rule">
                {[
                  {
                    label: "Request a demonstration",
                    note: "Walk through the platform against a problem of your own.",
                    href: "/contact?intent=demonstration",
                  },
                  {
                    label: "Contact AGX Technologies",
                    note: "General enquiries and partnerships.",
                    href: "/contact",
                  },
                  {
                    label: "Open the workbench",
                    note: "Run a calculation yourself. No account needed.",
                    href: "/jpmgx",
                  },
                ].map((action) => (
                  <Link
                    key={action.href}
                    href={action.href}
                    className="group flex items-center justify-between gap-6 px-6 py-5 transition-colors hover:bg-pale"
                  >
                    <span>
                      <span className="block text-[1.0625rem] font-medium text-navy">
                        {action.label}
                      </span>
                      <span className="mt-0.5 block text-[15px] text-body">{action.note}</span>
                    </span>
                    <span
                      aria-hidden
                      className="shrink-0 text-navy transition-transform duration-200 group-hover:translate-x-1"
                    >
                      &rarr;
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>
        </Container>
      </section>
    </>
  );
}
