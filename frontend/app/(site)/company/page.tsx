import type { Metadata } from "next";
import { Photograph } from "@/components/Photograph";
import { Reveal } from "@/components/Reveal";
import { ButtonLink, Container, Kicker, SectionHeading } from "@/components/primitives";

export const metadata: Metadata = {
  title: "Company",
  description: "About AGX Technologies and the principles the platform is built on.",
};

const PRINCIPLES = [
  {
    title: "The problem chooses the method",
    body: "There is no fixed workflow. Each problem is matched to a model from a registry of qualified ones. When nothing in the registry fits, the platform says so rather than forcing an answer out of a model that does not apply.",
  },
  {
    title: "Computation, not persuasion",
    body: "The mathematics is performed by tested, deterministic software. Interpretation of a described problem is a separate step, and a person confirms it before anything runs.",
  },
  {
    title: "State the limits with the result",
    body: "Every answer is published with its equations, its assumptions and what it does not establish. Quantities the evidence cannot determine are reported as undetermined.",
  },
  {
    title: "A person decides",
    body: "No result is final until a qualified person approves it. The inputs, the result, every verification check and the decision are kept together on the record.",
  },
];

export default function CompanyPage() {
  return (
    <>
      <section className="border-b border-rule">
        <Container className="py-16 lg:py-24">
          <Kicker>Company</Kicker>
          <h1 className="serif mt-3 max-w-4xl text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.06] text-navy">
            Engineering discipline, applied to software.
          </h1>
          <p className="mt-6 max-w-2xl text-[1.0625rem] leading-relaxed text-body">
            AGX Technologies builds computational infrastructure for engineering, science and the
            physical world. The company exists to make engineering answers checkable: to put the
            mathematics, the assumptions and the verification record in front of the client along
            with the number.
          </p>
        </Container>
      </section>

      <section className="border-b border-rule">
        <Container className="py-16 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-20">
            <Reveal>
              <div className="aspect-[4/5] max-w-[300px]">
                <Photograph
                  id="founder"
                  brief="Portrait photograph of Phillip Maraj, Founder. Supplied by AGX Technologies."
                  aspect="4/5"
                  sizes="300px"
                />
              </div>
            </Reveal>
            <Reveal delay={100}>
              <Kicker>Founder</Kicker>
              <h2 className="serif mt-3 text-[clamp(1.75rem,3.2vw,2.5rem)] leading-[1.12] text-navy">
                Phillip Maraj
              </h2>
              <div className="mt-6 space-y-5 text-[1.0625rem] leading-relaxed text-body">
                <p>
                  Engineering already has a careful way of arriving at an answer: state the problem,
                  model it, compute it, check the computation, then have a qualified person approve
                  it. That sequence is what makes an engineering result something you can rely on.
                </p>
                <p>
                  Phillip Maraj founded AGX Technologies to hold software to the same sequence, so
                  that a client receives an answer with its workings attached rather than an answer
                  they are asked to trust.
                </p>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>

      <section className="border-b border-rule bg-offwhite">
        <Container className="py-16 lg:py-24">
          <SectionHeading kicker="Principles" title="How we work." />
          <div className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
            {PRINCIPLES.map((principle) => (
              <Reveal key={principle.title}>
                <div className="border-t border-rule pt-5">
                  <h3 className="text-[1.0625rem] font-semibold text-navy">{principle.title}</h3>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-body">{principle.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </Container>
      </section>

      <section>
        <Container className="py-16 lg:py-24">
          <SectionHeading
            title="Bring us your next engineering challenge."
            lede="Describe the problem and we will tell you plainly whether there is a qualified way to calculate it."
          />
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/contact">Contact AGX Technologies</ButtonLink>
            <ButtonLink href="/jpmgx/start" variant="secondary">
              Submit a problem
            </ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
