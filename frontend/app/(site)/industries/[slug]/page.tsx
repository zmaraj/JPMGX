import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Photograph } from "@/components/Photograph";
import { Schematic } from "@/components/Schematic";
import { DomainModels } from "@/components/DomainModels";
import { ButtonLink, Container, Kicker, TextLink } from "@/components/primitives";
import { INDUSTRIES, getIndustry } from "@/lib/industries";

export function generateStaticParams() {
  return INDUSTRIES.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/industries/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const industry = getIndustry(slug);
  return industry
    ? { title: industry.name, description: industry.summary }
    : { title: "Industry" };
}

export default async function IndustryPage({ params }: PageProps<"/industries/[slug]">) {
  const { slug } = await params;
  const industry = getIndustry(slug);
  if (!industry) notFound();

  return (
    <>
      <section className="border-b border-rule">
        <Container className="py-16 lg:py-24">
          <Kicker>Industries</Kicker>
          <h1 className="serif mt-3 max-w-4xl text-[clamp(2.25rem,4.6vw,3.5rem)] leading-[1.06] text-navy">
            {industry.name}
          </h1>
          <p className="mt-6 max-w-2xl text-[1.0625rem] leading-relaxed text-body">
            {industry.description}
          </p>
          {industry.domainId && (
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/jpmgx/start">Submit a problem</ButtonLink>
              <ButtonLink href="/contact?intent=demonstration" variant="secondary">
                Request a demonstration
              </ButtonLink>
            </div>
          )}
        </Container>
      </section>

      <div className="border-b border-rule">
        <Photograph
          id={industry.photographId}
          brief={industry.photographBrief}
          aspect="21/9"
          priority
          sizes="100vw"
          className="w-full"
          // Until a licensed photograph is cleared, show the schematic for this
          // industry's model rather than leaving the band empty (V3.0 section 4).
          fallback={
            industry.schematic ? (
              <Container className="py-10">
                <div className="mx-auto max-w-2xl">
                  <Schematic kind={industry.schematic} aspect="16/9" />
                </div>
              </Container>
            ) : null
          }
        />
      </div>

      {industry.questions.length > 0 && (
        <section className="border-b border-rule">
          <Container className="py-16 lg:py-20">
            <div className="grid gap-10 lg:grid-cols-[18rem_1fr] lg:gap-16">
              <h2 className="serif text-[1.5rem] leading-tight text-navy">
                Questions AGX can answer here
              </h2>
              <ul className="divide-y divide-rule border-y border-rule">
                {industry.questions.map((q) => (
                  <li key={q} className="py-4 text-[1.0625rem] leading-relaxed text-navy">
                    {q}
                  </li>
                ))}
              </ul>
            </div>
          </Container>
        </section>
      )}

      <section>
        <Container className="py-16 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[18rem_1fr] lg:gap-16">
            <div>
              <h2 className="serif text-[1.5rem] leading-tight text-navy">
                Calculation models
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-body">
                Read from the model registry in the running service, so this list is always what is
                actually available.
              </p>
            </div>
            <DomainModels domainId={industry.domainId} />
          </div>
          <div className="mt-12 border-t border-rule pt-8">
            <TextLink href="/industries">All industries</TextLink>
          </div>
        </Container>
      </section>
    </>
  );
}
