import type { Metadata } from "next";
import { ButtonLink, Container, Kicker } from "@/components/primitives";
import { CONTACT, mailto } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Contact",
  description: `Submit an engineering problem to AGX Technologies, or contact ${CONTACT.name} directly.`,
};

/**
 * Contact, directive section 9.9.
 *
 * Section 3 forbids non-functional interface controls, so there is no message form
 * here: there is no contact endpoint in the backend to receive one. Every action on
 * this page works — the workbench accepts a problem directly, and the telephone and
 * email links open the reader's own client.
 */
const ROUTES = [
  {
    label: "Telephone",
    value: CONTACT.phoneDisplay,
    href: `tel:${CONTACT.phoneE164}`,
    note: `Speak to ${CONTACT.name} directly.`,
  },
  {
    label: "Email",
    value: CONTACT.email,
    href: mailto("Enquiry for AGX Technologies"),
    note: "General enquiries and partnerships.",
  },
  {
    label: "Request a demonstration",
    value: CONTACT.email,
    href: mailto("Request for a JPMGX demonstration"),
    note: "Walk through the platform against a problem of your own.",
  },
];

export default function ContactPage() {
  return (
    <>
      <section className="border-b border-rule">
        <Container className="py-16 lg:py-24">
          <Kicker>Contact</Kicker>
          <h1 className="serif h-section mt-4 max-w-4xl">
            Bring us your next engineering challenge.
          </h1>
          <p className="measure mt-6 text-[1.0625rem] leading-relaxed text-body lg:text-[1.1875rem]">
            Describe the problem and we will tell you plainly whether there is a qualified way to
            calculate it. If there is not, we will say so rather than approximate one.
          </p>
        </Container>
      </section>

      <section>
        <Container className="py-16 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:gap-20">
            <div>
              <h2 className="serif h-sub">Submit a problem</h2>
              <p className="measure mt-4 text-[1.0625rem] leading-relaxed text-body">
                The fastest route is to run it yourself. Describe the situation in the workbench,
                confirm the values that were understood from your description, and the calculation
                service returns a result with its record attached. There is no account to create.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink href="/jpmgx/start" className="group" withArrow>
                  Open the workbench
                </ButtonLink>
                <ButtonLink href="/platform" variant="secondary">
                  What it can calculate
                </ButtonLink>
              </div>
            </div>

            <div>
              <h2 className="serif h-sub">Speak to us</h2>
              <p className="measure mt-4 text-[1.0625rem] leading-relaxed text-body">
                {CONTACT.name}, {CONTACT.role}.
              </p>

              <div className="mt-7 divide-y divide-rule border-y border-rule">
                {ROUTES.map((route) => (
                  <a
                    key={route.label + route.href}
                    href={route.href}
                    className="group flex items-center justify-between gap-6 py-5 transition-colors hover:text-navy"
                  >
                    <span className="min-w-0">
                      <span className="block text-[1.0625rem] font-medium text-navy">
                        {route.label}
                      </span>
                      <span className="num mt-0.5 block truncate text-[15px] text-body">
                        {route.value}
                      </span>
                      <span className="mt-0.5 block text-[14px] text-muted">{route.note}</span>
                    </span>
                    <span
                      aria-hidden
                      className="shrink-0 text-navy transition-transform duration-200 group-hover:translate-x-1"
                    >
                      &rarr;
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
