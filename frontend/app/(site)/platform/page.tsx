import type { Metadata } from "next";
import { Photograph } from "@/components/Photograph";
import { Reveal } from "@/components/Reveal";
import {
  ButtonLink,
  Container,
  Kicker,
  SectionHeading,
  StatusLabel,
  TextLink,
} from "@/components/primitives";

export const metadata: Metadata = {
  title: "Platform",
  description:
    "JPMGX turns a described engineering problem into a mathematical model, computes it deterministically, verifies the result and records a person's decision.",
};

/**
 * Component status, directive section 9.8 and section 5 of the development directive.
 *
 * Every row reflects software that exists in this repository. A capability that has
 * only been designed or described is marked as such; an internally passing test is not
 * reported as independent verification.
 */
const COMPONENTS: {
  name: string;
  does: string;
  status: "ok" | "warn" | "faint";
  label: string;
}[] = [
  {
    name: "Problem intake",
    does: "Reads a typed description, a PDF, a spreadsheet or a photograph, and proposes which model applies and which values the evidence states. Values that were not stated are left blank.",
    status: "warn",
    label: "Running, keyword based",
  },
  {
    name: "Mathematical structure",
    does: "Turns the problem into a typed structure with named quantities, units, governing equations and assumptions, validated before anything is computed.",
    status: "ok",
    label: "Running",
  },
  {
    name: "Calculation models",
    does: "Six qualified models: compressor cycling, cooling capacity and coefficient of performance, DC bus transients, quadcopter hover balance, radio horizon, and pump affinity laws.",
    status: "warn",
    label: "Six models",
  },
  {
    name: "Consistency checking",
    does: "Recomputes every result by a separate algebraic route and tests it against physical bounds. A failed check blocks approval. These are internal consistency checks, not third-party validation.",
    status: "ok",
    label: "Running",
  },
  {
    name: "Decision record",
    does: "Keeps each request, the values used, the result, every check and the approval decision, with a SHA-256 fingerprint of the mathematical structure.",
    status: "warn",
    label: "Running, local database",
  },
  {
    name: "Engineering workbench",
    does: "The interface where a problem is submitted, its values confirmed, the calculation run and the result reviewed.",
    status: "ok",
    label: "Running",
  },
  {
    name: "Time-dependent simulation",
    does: "Transient analysis, parameter sweeps and dynamic system simulation beyond endpoint calculations.",
    status: "faint",
    label: "Not built",
  },
  {
    name: "Three-dimensional visualisation",
    does: "Interactive equipment models, cutaway views and animation driven by computed physical state.",
    status: "faint",
    label: "Not built",
  },
  {
    name: "Commercial evaluation",
    does: "Translating an engineering result into cost, saving and payback figures.",
    status: "faint",
    label: "Not built",
  },
  {
    name: "Accounts and access control",
    does: "Sign-in, organisations, client data separation and role-based permissions.",
    status: "faint",
    label: "Not built",
  },
];

const VERIFICATION = [
  {
    title: "Recomputation by a separate route",
    body: "Each model carries a verification routine that derives the same answer through different algebra. Cycle period multiplied by cycles per hour must equal sixty minutes. Energy change computed as a difference must match the factored form. A disagreement beyond tolerance is a failed check.",
  },
  {
    title: "Physical bounds",
    body: "Results are tested against limits that physics imposes regardless of the arithmetic: a duty fraction above one hundred per cent, an average input exceeding the running input, or energy rising while voltage magnitude falls are all rejected.",
  },
  {
    title: "Units before computation",
    body: "Every declared input carries a unit and an accepted range. Values outside the range, values of the wrong type, and non-finite values are refused before the model runs, naming the input at fault.",
  },
  {
    title: "What a check does not prove",
    body: "These checks establish that a calculation is internally consistent and physically plausible. They are not independent scientific validation by a third party, and the platform does not describe them as such.",
  },
];

export default function PlatformPage() {
  return (
    <>
      <section className="border-b border-rule">
        <Container className="py-16 lg:py-24">
          <Kicker>The platform</Kicker>
          <h1 className="serif mt-3 max-w-4xl text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.06] text-navy">
            JPMGX
          </h1>
          <p className="mt-6 max-w-2xl text-[1.0625rem] leading-relaxed text-body">
            JPMGX is the computational platform behind AGX Technologies. It converts a described
            problem into an explicit mathematical structure, computes it with deterministic software,
            checks the result for consistency by a separate algebraic route, and records the decision a qualified person
            makes about it.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink href="/jpmgx">Launch JPMGX</ButtonLink>
            <ButtonLink href="/#demonstration" variant="secondary">
              See a worked demonstration
            </ButtonLink>
          </div>
        </Container>
      </section>

      <section className="border-b border-rule">
        <Container className="py-16 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-20">
            <Reveal>
              <SectionHeading
                kicker="The principle"
                title="The reading is separate from the arithmetic."
                lede="Language models are good at making sense of a messy description and poor at arithmetic. JPMGX uses each for what it is good at. Interpretation proposes a model and a set of values. A person confirms them. Tested software performs every calculation."
              />
              <p className="mt-5 text-[1.0625rem] leading-relaxed text-body">
                That separation is what makes a result checkable. The mathematics lives in one place,
                in version-controlled source with tests against worked examples, so there is never a
                second implementation to disagree with the first.
              </p>
            </Reveal>
            <Reveal delay={100}>
              <Photograph
                id="platform-detail"
                brief="Detailed equipment photograph: instrumentation, a control panel, or a measurement setup in a working environment."
                aspect="4/3"
                sizes="(min-width: 1024px) 50vw, 100vw"
              />
            </Reveal>
          </div>
        </Container>
      </section>

      <section id="capabilities" className="scroll-mt-20 border-b border-rule bg-offwhite">
        <Container className="py-16 lg:py-24">
          <SectionHeading
            kicker="Capabilities"
            title="What is running, and what is not."
            lede="An honest statement of the platform as it stands. A component marked as not built has been designed but not implemented, and nothing on this site offers it as an available capability."
          />
          <div className="mt-12 divide-y divide-rule border-y border-rule">
            {COMPONENTS.map((component) => (
              <div
                key={component.name}
                className="grid gap-x-8 gap-y-2 py-6 md:grid-cols-[16rem_1fr_12rem]"
              >
                <h3 className="text-[1.0625rem] font-semibold text-navy">{component.name}</h3>
                <p className="text-[15px] leading-relaxed text-body">{component.does}</p>
                <div className="md:text-right">
                  <StatusLabel tone={component.status}>{component.label}</StatusLabel>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section id="verification" className="scroll-mt-20">
        <Container className="py-16 lg:py-24">
          <SectionHeading
            kicker="Verification"
            title="How a result is checked before you see it."
          />
          <div className="mt-12 grid gap-x-16 gap-y-10 md:grid-cols-2">
            {VERIFICATION.map((item) => (
              <Reveal key={item.title}>
                <div className="border-t border-rule pt-5">
                  <h3 className="text-[1.0625rem] font-semibold text-navy">{item.title}</h3>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-body">{item.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="mt-12 border-t border-rule pt-8">
            <TextLink href="/research">Read the method notes</TextLink>
          </div>
        </Container>
      </section>
    </>
  );
}
