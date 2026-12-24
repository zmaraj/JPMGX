import type { Metadata } from "next";
import Link from "next/link";
import { Photograph } from "@/components/Photograph";
import { Reveal } from "@/components/Reveal";
import { Container, Kicker, SectionHeading, StatusLabel, TextLink } from "@/components/primitives";
import { INDUSTRIES } from "@/lib/industries";

export const metadata: Metadata = {
  title: "Industries",
  description:
    "The engineering areas AGX Technologies can calculate for today, and the areas it cannot yet.",
};

export default function IndustriesPage() {
  const available = INDUSTRIES.filter((i) => i.domainId !== null);
  const planned = INDUSTRIES.filter((i) => i.domainId === null);

  return (
    <>
      <section className="border-b border-rule">
        <Container className="py-16 lg:py-24">
          <Kicker>Industries</Kicker>
          <h1 className="serif mt-3 max-w-4xl text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.06] text-navy">
            Built for the real world.
          </h1>
          <p className="mt-6 max-w-2xl text-[1.0625rem] leading-relaxed text-body">
            AGX takes on a problem when a qualified, tested calculation exists for it. Below is what
            that covers today, stated plainly, along with the areas where nothing has been qualified
            yet.
          </p>
        </Container>
      </section>

      <section className="border-b border-rule">
        <Container className="py-16 lg:py-24">
          <div className="space-y-16 lg:space-y-24">
            {available.map((industry, i) => (
              <Reveal key={industry.slug}>
                <article
                  className={`grid gap-8 lg:items-center lg:gap-16 ${
                    i % 2 === 0 ? "lg:grid-cols-[1.1fr_1fr]" : "lg:grid-cols-[1fr_1.1fr]"
                  }`}
                >
                  <div className={i % 2 === 0 ? "" : "lg:order-2"}>
                    <Photograph
                      id={industry.photographId}
                      brief={industry.photographBrief}
                      aspect={i % 2 === 0 ? "3/2" : "4/3"}
                      sizes="(min-width: 1024px) 55vw, 100vw"
                    />
                  </div>
                  <div className={i % 2 === 0 ? "" : "lg:order-1"}>
                    <h2 className="serif text-[1.75rem] leading-tight text-navy">{industry.name}</h2>
                    <p className="mt-4 text-[1.0625rem] leading-relaxed text-body">
                      {industry.description}
                    </p>
                    {industry.questions.length > 0 && (
                      <ul className="mt-6 space-y-2.5 border-t border-rule pt-5">
                        {industry.questions.map((q) => (
                          <li key={q} className="text-[15px] leading-relaxed text-navy">
                            {q}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-6">
                      <TextLink href={`/industries/${industry.slug}`}>
                        {industry.name} at AGX
                      </TextLink>
                    </div>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      {planned.length > 0 && (
        <section>
          <Container className="py-16 lg:py-24">
            <SectionHeading
              kicker="Not available yet"
              title="Areas the platform is built to extend into."
              lede="These are listed because the architecture supports them, not because they can be calculated today. Nothing here is offered as a capability."
            />
            <div className="mt-10 divide-y divide-rule border-y border-rule">
              {planned.map((industry) => (
                <div key={industry.slug} className="flex flex-wrap items-baseline justify-between gap-4 py-6">
                  <div className="max-w-2xl">
                    <h3 className="text-[1.0625rem] font-semibold text-navy">{industry.name}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-body">{industry.summary}</p>
                  </div>
                  <StatusLabel tone="faint">No qualified model</StatusLabel>
                </div>
              ))}
            </div>
            <p className="mt-8 text-[15px] text-body">
              If your problem is not covered,{" "}
              <Link href="/contact" className="border-b border-brand pb-0.5 font-medium text-navy">
                tell us about it
              </Link>
              . We will say plainly whether it can be calculated.
            </p>
          </Container>
        </section>
      )}
    </>
  );
}
