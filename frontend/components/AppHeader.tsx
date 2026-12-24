"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Chrome for the JPMGX product application, directive section 6. Deliberately
 * different from the corporate header: denser, utilitarian, and scoped to the work
 * rather than to marketing navigation.
 */
const NAV = [
  { label: "Workbench", href: "/jpmgx" },
  { label: "New request", href: "/jpmgx/start" },
  { label: "History", href: "/jpmgx/runs" },
];

export function AppHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-rule bg-white">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3 lg:px-8">
        <Link href="/jpmgx" className="flex items-baseline gap-2.5">
          <span className="serif text-[17px] text-navy">JPMGX</span>
          <span className="hidden text-[12px] text-faint sm:inline">
            AGX Technologies
          </span>
        </Link>

        <nav className="flex items-center gap-5 text-[14px]" aria-label="Workbench">
          {NAV.map((item) => {
            const active =
              item.href === "/jpmgx" ? pathname === "/jpmgx" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`py-1 transition-colors ${
                  active ? "font-medium text-navy" : "text-body hover:text-navy"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/"
          className="ml-auto text-[14px] text-body transition-colors hover:text-navy"
        >
          <span aria-hidden>&larr;</span> agxtechnologies
        </Link>
      </div>
    </header>
  );
}
