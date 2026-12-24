"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

/**
 * Header for the JPMGX application, directive V3.0 section 6.
 *
 * Desktop: brand on the left with its AGX attribution, navigation centred with
 * generous spacing, and the return link on the right. "New request" is a primary
 * steel-blue action rather than a plain link. Height sits at 80px, inside the
 * 76-88px the directive specifies.
 *
 * Mobile: brand and the new-request action stay on the first row with a menu
 * button; navigation moves to a collapsible panel, so nothing wraps unpredictably
 * and nothing overflows horizontally.
 */
const NAV = [
  { label: "Workbench", href: "/jpmgx" },
  { label: "New request", href: "/jpmgx/start" },
  { label: "History", href: "/jpmgx/runs" },
];

export function AppHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/jpmgx" ? pathname === "/jpmgx" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-50 border-b border-rule bg-white">
      <div className="mx-auto flex h-20 max-w-[1400px] items-center gap-3 px-5 sm:gap-6 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-10">
        {/* Brand, visually separated from the navigation */}
        <Link href="/jpmgx" className="flex shrink-0 flex-col justify-center leading-none lg:justify-self-start">
          <span className="serif text-[22px] tracking-tight">JPMGX</span>
          <span className="mt-1 hidden text-[11px] leading-none text-muted sm:block">
            Powered by AGX Technologies
          </span>
        </Link>

        {/* Centre navigation */}
        <nav className="hidden items-center justify-center gap-8 lg:flex xl:gap-9" aria-label="Workbench">
          {NAV.filter((n) => n.label !== "New request").map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={`relative py-2 text-[15px] transition-colors ${
                isActive(item.href)
                  ? "font-medium text-navy after:absolute after:inset-x-0 after:-bottom-[1.6rem] after:h-0.5 after:bg-brand"
                  : "text-body hover:text-navy"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/jpmgx/start"
            aria-current={isActive("/jpmgx/start") ? "page" : undefined}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-brand px-5 text-[15px] font-medium text-navy transition-colors hover:bg-steel-light"
          >
            New request
          </Link>
        </nav>

        {/* Return to the corporate site */}
        <Link
          href="/"
          className="ml-auto hidden shrink-0 whitespace-nowrap text-[15px] text-body transition-colors hover:text-navy lg:ml-0 lg:block lg:justify-self-end"
        >
          <span aria-hidden>&larr;</span> Back to AGX Technologies
        </Link>

        {/* Mobile: the primary action stays reachable, the rest collapses */}
        <div className="ml-auto flex items-center gap-2 lg:hidden">
          <Link
            href="/jpmgx/start"
            className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-lg bg-brand px-3.5 text-[13px] font-medium text-navy sm:px-4 sm:text-[14px]"
          >
            New request
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="jpmgx-mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-navy transition-colors hover:bg-pale"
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
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M3 7h18M3 12h18M3 17h18" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav id="jpmgx-mobile-nav" className="border-t border-rule bg-white lg:hidden" aria-label="Workbench">
          <div className="px-6 py-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={`block border-b border-rule py-3.5 text-[16px] last:border-b-0 ${
                  isActive(item.href) ? "font-medium text-navy" : "text-body"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="block border-t border-rule py-3.5 text-[16px] text-body"
            >
              <span aria-hidden>&larr;</span> Back to AGX Technologies
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
