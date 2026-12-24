"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/**
 * Corporate navigation, directive sections 8 and 9. Structure is unchanged:
 * AGX Technologies | Platform | Industries | Research | Company, with Contact and
 * Launch JPMGX on the right. The dropdown closes on selection, on Escape, and on a
 * click outside.
 */
const NAV: { label: string; href: string; items?: { label: string; href: string; note: string }[] }[] = [
  {
    label: "Platform",
    href: "/platform",
    items: [
      { label: "Overview", href: "/platform", note: "How JPMGX turns a problem into a checked result" },
      { label: "Capabilities", href: "/platform#capabilities", note: "What is running today" },
      { label: "Verification", href: "/platform#verification", note: "How results are checked" },
    ],
  },
  { label: "Industries", href: "/industries" },
  { label: "Research", href: "/research" },
  { label: "Company", href: "/company" },
];

export function SiteHeader() {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-rule bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-5 py-3.5 sm:gap-8 sm:px-6 lg:px-10">
        <Link href="/" className="serif shrink-0 text-[17px] leading-none sm:text-[19px]">
          AGX&nbsp;Technologies
        </Link>

        <div ref={navRef} className="hidden flex-1 items-center gap-7 lg:flex">
          {NAV.map((item) =>
            item.items ? (
              <div key={item.label} className="relative">
                <button
                  type="button"
                  aria-expanded={openMenu === item.label}
                  aria-haspopup="true"
                  onClick={() => setOpenMenu(openMenu === item.label ? null : item.label)}
                  className="flex items-center gap-1.5 py-1.5 text-[15px] text-body transition-colors hover:text-navy"
                >
                  {item.label}
                  <svg
                    width="11"
                    height="7"
                    viewBox="0 0 14 9"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                    className={`transition-transform duration-200 ${
                      openMenu === item.label ? "rotate-180" : ""
                    }`}
                  >
                    <path d="M1 1.5l6 6 6-6" />
                  </svg>
                </button>
                {openMenu === item.label && (
                  <div className="absolute left-0 top-full z-50 mt-2.5 w-[21rem] rounded-lg border border-rule-strong bg-white p-1.5 shadow-[0_10px_24px_-14px_rgba(16,36,58,0.35)]">
                    {item.items.map((sub) => (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setOpenMenu(null)}
                        className="block rounded-md px-3 py-2.5 transition-colors hover:bg-pale"
                      >
                        <span className="block text-[15px] font-medium text-navy">{sub.label}</span>
                        <span className="mt-0.5 block text-[13px] leading-snug text-muted">
                          {sub.note}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="py-1.5 text-[15px] text-body transition-colors hover:text-navy"
              >
                {item.label}
              </Link>
            ),
          )}
        </div>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <Link
            href="/contact"
            className="hidden px-2 text-[15px] text-body transition-colors hover:text-navy sm:block"
          >
            Contact
          </Link>
          <Link
            href="/jpmgx"
            className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-lg bg-brand px-3.5 text-[13px] font-medium text-navy transition-colors duration-200 hover:bg-steel-light sm:px-5 sm:text-[15px]"
          >
            Launch JPMGX
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-controls="site-mobile-nav"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-navy transition-colors hover:bg-pale lg:hidden"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              aria-hidden
            >
              {mobileOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M3 7h18M3 12h18M3 17h18" />}
            </svg>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav id="site-mobile-nav" className="border-t border-rule bg-white lg:hidden" aria-label="Main">
          <div className="px-6 py-1">
            {NAV.map((item) => (
              <div key={item.label} className="border-b border-rule last:border-b-0">
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block py-3.5 text-[16px] font-medium text-navy"
                >
                  {item.label}
                </Link>
                {item.items && (
                  <div className="pb-3 pl-4">
                    {item.items
                      .filter((sub) => sub.href !== item.href)
                      .map((sub) => (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={() => setMobileOpen(false)}
                          className="block py-2 text-[15px] text-muted"
                        >
                          {sub.label}
                        </Link>
                      ))}
                  </div>
                )}
              </div>
            ))}
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="block border-t border-rule py-3.5 text-[16px] font-medium text-navy"
            >
              Contact
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
