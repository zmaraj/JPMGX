import type { Metadata } from "next";
import { ModelMethod } from "@/components/ModelMethod";
import { Container, Kicker } from "@/components/primitives";
import { RESEARCH_NOTES } from "@/lib/research";

export const metadata: Metadata = {
  title: "Research",
  description:
    "Method notes describing the mathematics behind each AGX calculation model, its assumptions and the limits of what it can determine.",
};

export default function ResearchPage() {
  return (
    <>
      <section className="border-b border-rule">
        <Container className="py-16 lg:py-24">
          <Kicker>Research and insights</Kicker>
          <h1 className="serif mt-3 max-w-4xl text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.06] text-navy">
            Method notes.
          </h1>
          <p className="mt-6 max-w-2xl text-[1.0625rem] leading-relaxed text-body">
            Every calculation AGX publishes is backed by a model in the platform registry. Each note
            below describes one of them: the mathematics it uses, the assumptions it depends on, and
            a plain statement of what it does not determine. The equations and limits are read from
            the running service, so they cannot drift from the software.
          </p>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-faint">
            These are engineering method notes, not peer-reviewed publications. AGX Technologies
            does not list papers, case studies or research findings it has not produced.
          </p>
        </Container>
      </section>

      <section>
        <Container className="py-8 lg:py-12">
          <div className="divide-y divide-rule">
            {RESEARCH_NOTES.map((note) => (
              <ModelMethod key={note.slug} note={note} />
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
