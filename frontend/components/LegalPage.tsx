import { Container, Kicker, StatusLabel } from "@/components/primitives";

/**
 * Shared layout for the privacy, terms and security pages.
 *
 * Each of those pages describes what this release actually does, verified against the
 * source, and states plainly where a binding policy has not yet been drafted. The
 * `notice` is rendered prominently so a reader is never left to assume that a factual
 * description is a finalised legal instrument.
 */
export function LegalPage({
  title,
  notice,
  sections,
}: {
  title: string;
  notice: string;
  sections: { heading: string; body: string[] }[];
}) {
  return (
    <>
      <section className="border-b border-rule">
        <Container className="py-16 lg:py-20">
          <Kicker>Legal</Kicker>
          <h1 className="serif mt-3 text-[clamp(2.25rem,4.6vw,3.25rem)] leading-[1.06] text-navy">
            {title}
          </h1>
          <div className="mt-8 max-w-3xl border border-rule bg-offwhite p-6">
            <StatusLabel tone="warn">Please read this first</StatusLabel>
            <p className="mt-3 text-[15px] leading-relaxed text-body">{notice}</p>
          </div>
        </Container>
      </section>

      <section>
        <Container className="py-12 lg:py-16">
          <div className="max-w-3xl divide-y divide-rule">
            {sections.map((section) => (
              <section key={section.heading} className="py-9 first:pt-0">
                <h2 className="serif text-[1.375rem] leading-snug text-navy">{section.heading}</h2>
                <div className="mt-4 space-y-4">
                  {section.body.map((paragraph) => (
                    <p key={paragraph} className="text-[1.0625rem] leading-relaxed text-body">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
