import Link from "next/link";
import type { ReactNode } from "react";

export function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-[15px] font-medium text-white transition-all duration-200 hover:bg-accent-dark hover:shadow-[0_12px_24px_-10px_rgba(79,93,117,0.95)]"
    >
      {children}
      <span className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden>
        →
      </span>
    </Link>
  );
}

export function SecondaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-block rounded-full border border-[#d5dbe5] bg-white/60 px-6 py-3 text-[15px] font-medium text-ink transition-colors duration-200 hover:border-accent hover:text-accent"
    >
      {children}
    </Link>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 text-sm font-medium text-amber-deep">
      <span className="h-1.5 w-1.5 rounded-full bg-amber" aria-hidden />
      {children}
    </p>
  );
}

const TONE_BG = {
  default: "",
  sky: "bg-sky",
} as const;

export function Section({
  id,
  eyebrow,
  title,
  intro,
  tone = "default",
  children,
}: {
  id?: string;
  eyebrow?: string;
  title: string;
  intro?: string;
  tone?: keyof typeof TONE_BG;
  children?: ReactNode;
}) {
  return (
    <section id={id} className={`scroll-mt-20 py-20 ${TONE_BG[tone]}`}>
      <div className="mx-auto max-w-6xl px-6">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 className="mt-3 max-w-3xl font-display text-[32px] font-semibold leading-[1.15] tracking-tight text-ink">
          {title}
        </h2>
        {intro && <p className="mt-4 max-w-2xl text-[17px] text-muted">{intro}</p>}
        {children && <div className="mt-10">{children}</div>}
      </div>
    </section>
  );
}

export function StatusPill({ tone, children }: { tone: "ok" | "warn" | "faint"; children: ReactNode }) {
  const color = { ok: "text-ok", warn: "text-warn", faint: "text-faint" }[tone];
  const dot = { ok: "bg-ok", warn: "bg-warn", faint: "bg-faint" }[tone];
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-medium ${color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />
      {children}
    </span>
  );
}
