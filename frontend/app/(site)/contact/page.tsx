import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, Container, Kicker, StatusLabel } from "@/components/primitives";

export const metadata: Metadata = {
  title: "Contact",
  description: "Submit an engineering problem to AGX Technologies or request a demonstration.",
};

/**
 * Contact, directive section 9.9.
 *
 * Section 3 forbids non-functional interface controls, so this page does not present a
 * message form that has nowhere to send a message: there is no contact endpoint in the
 * backend yet. It offers the route that genuinely works today, which is submitting the
 * problem through the workbench, plus an email address when one has been configured.
 * No telephone number, postal address or email is invented here.
 */
const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";

export default function ContactPage() {
  return (
    <>
      <section className="border-b border-rule">
        <Container className="py-16 lg:py-24">
          <Kicker>Contact</Kicker>
          <h1 className="serif mt-3 max-w-4xl text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.06] text-navy">
            Bring us your next engineering challenge.
          </h1>
          <p className="mt-6 max-w-2xl text-[1.0625rem] leading-relaxed text-body">
            Describe the problem and we will tell you plainly whether there is a qualified way to
            calculate it. If there is not, we will say so rather than approximate one.
          </p>
        </Container>
      </section>

      <section>
        <Container className="py-16 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
            <div>
              <h2 className="serif text-[1.75rem] leading-tight text-navy">
                Submit a problem
              </h2>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-body">
                The fastest route is to run it yourself. Describe the situation in the workbench,
                confirm the values that were understood from your description, and the calculation
                service will return a result with its verification record attached. There is no
                account to create.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink href="/jpmgx/start">Open the workbench</ButtonLink>
                <ButtonLink href="/platform" variant="secondary">
                  What it can calculate
                </ButtonLink>
              </div>
            </div>

            <div>
              <h2 className="serif text-[1.75rem] leading-tight text-navy">
                Request a demonstration
              </h2>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-body">
                For a walkthrough of the platform against a problem of your own, get in touch
                directly.
              </p>

              {CONTACT_EMAIL ? (
                <div className="mt-7 divide-y divide-rule border-y border-rule">
                  <a
                    href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Request for a JPMGX demonstration")}`}
                    className="group flex items-center justify-between gap-6 py-5"
                  >
                    <span>
                      <span className="block text-[1.0625rem] font-medium text-navy">
                        Request a demonstration
                      </span>
                      <span className="num mt-0.5 block text-[15px] text-body">{CONTACT_EMAIL}</span>
                    </span>
                    <span
                      aria-hidden
                      className="shrink-0 text-navy transition-transform duration-200 group-hover:translate-x-1"
                    >
                      &rarr;
                    </span>
                  </a>
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="group flex items-center justify-between gap-6 py-5"
                  >
                    <span>
                      <span className="block text-[1.0625rem] font-medium text-navy">
                        General enquiries
                      </span>
                      <span className="num mt-0.5 block text-[15px] text-body">{CONTACT_EMAIL}</span>
                    </span>
                    <span
                      aria-hidden
                      className="shrink-0 text-navy transition-transform duration-200 group-hover:translate-x-1"
                    >
                      &rarr;
                    </span>
                  </a>
                </div>
              ) : (
                <div className="mt-7 border border-dashed border-rule-strong bg-offwhite p-6">
                  <StatusLabel tone="warn">Contact address not configured</StatusLabel>
                  <p className="mt-3 text-[15px] leading-relaxed text-body">
                    No published contact address has been set for this deployment, and AGX does not
                    display one it has not been given. Set{" "}
                    <code className="font-mono text-[13px] text-navy">
                      NEXT_PUBLIC_CONTACT_EMAIL
                    </code>{" "}
                    to publish it here, or route enquiries through a form endpoint once one exists.
                  </p>
                  <p className="mt-3 text-[15px] leading-relaxed text-body">
                    In the meantime, the workbench accepts a problem directly and keeps it on the
                    record:{" "}
                    <Link
                      href="/jpmgx/start"
                      className="border-b border-brand pb-0.5 font-medium text-navy"
                    >
                      submit a problem
                    </Link>
                    .
                  </p>
                </div>
              )}
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
