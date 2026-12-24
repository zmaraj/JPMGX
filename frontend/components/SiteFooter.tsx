import Link from "next/link";
import { Container } from "@/components/primitives";
import { CONTACT, mailto } from "@/lib/contact";

/** Multi-column corporate footer, directive section 9.10. */
const COLUMNS: { heading: string; links: { label: string; href: string }[] }[] = [
  {
    heading: "Platform",
    links: [
      { label: "Overview", href: "/platform" },
      { label: "Capabilities", href: "/platform#capabilities" },
      { label: "Verification", href: "/platform#verification" },
      { label: "Launch JPMGX", href: "/jpmgx" },
    ],
  },
  {
    heading: "Industries",
    links: [
      { label: "All industries", href: "/industries" },
      { label: "HVAC and refrigeration", href: "/industries/hvac" },
      { label: "Aerospace and drones", href: "/industries/aerospace" },
      { label: "Electrical power", href: "/industries/power" },
    ],
  },
  {
    heading: "Research",
    links: [
      { label: "Notes and methods", href: "/research" },
      { label: "Calculation models", href: "/platform#capabilities" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About AGX", href: "/company" },
      { label: "Contact", href: "/contact" },
      { label: "Submit a problem", href: "/jpmgx/start" },
    ],
  },
];

const LEGAL = [
  { label: "Privacy", href: "/legal/privacy" },
  { label: "Terms", href: "/legal/terms" },
  { label: "Security", href: "/legal/security" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-navy text-on-navy">
      <Container className="py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.3fr_repeat(4,1fr)]">
          <div>
            <p className="serif text-[19px] text-white">AGX Technologies</p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-on-navy-muted">
              Computational intelligence for engineering, science and the physical world.
            </p>
            <ul className="mt-5 space-y-1.5 text-sm">
              <li>
                <a
                  href={`tel:${CONTACT.phoneE164}`}
                  className="num text-on-navy-muted transition-colors hover:text-white"
                >
                  {CONTACT.phoneDisplay}
                </a>
              </li>
              <li>
                <a
                  href={mailto("Enquiry for AGX Technologies")}
                  className="text-on-navy-muted transition-colors hover:text-white"
                >
                  {CONTACT.email}
                </a>
              </li>
            </ul>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.heading}>
              <p className="text-[13px] font-semibold text-white">{col.heading}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-on-navy-muted transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 border-t border-on-navy-rule pt-6">
          <p className="max-w-3xl text-[13px] leading-relaxed text-on-navy-muted">
            Results published by AGX Technologies are calculated from values supplied by the client.
            They are not measurements, and unless a report states otherwise they have not been
            independently validated by a third party. They do not replace review by a qualified
            engineer, and should not be relied on for safety-critical decisions.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-[13px] text-on-navy-muted">
              &copy; {new Date().getFullYear()} AGX Technologies. All rights reserved.
            </p>
            <ul className="flex flex-wrap gap-6">
              {LEGAL.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[13px] text-on-navy-muted transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </footer>
  );
}
