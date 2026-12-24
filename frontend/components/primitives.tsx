import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/* --- Buttons, directive section 7 ---------------------------------------------
   8px radius, 44px minimum touch target, medium weight, subtle hover, visible
   keyboard focus, clear disabled state. No shadows, no glow, no pills.

   Contrast was measured: #10243A on #8097BC is 5.29:1 and passes. White on
   #8097BC is 2.97:1 and fails, so the primary button uses navy text as the
   directive specifies. */

const BUTTON_BASE =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-medium transition-colors duration-200 disabled:cursor-not-allowed";

export const BUTTON_VARIANTS = {
  primary:
    "bg-brand text-navy hover:bg-steel-light disabled:bg-disabled disabled:text-on-disabled",
  /** The dominant action in a group, where a pale fill would not carry enough weight. */
  strong:
    "bg-navy text-white hover:bg-navy-deep disabled:bg-disabled disabled:text-on-disabled",
  secondary:
    "border border-rule-strong bg-white text-navy hover:bg-pale hover:border-steel disabled:bg-disabled disabled:text-on-disabled disabled:border-transparent",
  /** For use over photography or video: high contrast against a dark overlay. */
  onDark:
    "bg-white text-navy hover:bg-steel-light disabled:bg-white/50 disabled:text-faint",
  onDarkOutline:
    "border border-white/70 text-white hover:bg-white/15 hover:border-white disabled:border-white/30 disabled:text-white/50",
} as const;

export type ButtonVariant = keyof typeof BUTTON_VARIANTS;

export function ButtonLink({
  href,
  variant = "primary",
  withArrow = false,
  children,
  className = "",
  ...rest
}: {
  href: string;
  variant?: ButtonVariant;
  withArrow?: boolean;
  children: ReactNode;
  className?: string;
} & Omit<ComponentProps<typeof Link>, "href" | "children" | "className">) {
  return (
    <Link href={href} className={`${BUTTON_BASE} ${BUTTON_VARIANTS[variant]} ${className}`} {...rest}>
      {children}
      {withArrow && (
        <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5">
          &rarr;
        </span>
      )}
    </Link>
  );
}

export function Button({
  variant = "primary",
  children,
  className = "",
  ...rest
}: {
  variant?: ButtonVariant;
  children: ReactNode;
  className?: string;
} & ComponentProps<"button">) {
  return (
    <button className={`${BUTTON_BASE} ${BUTTON_VARIANTS[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}

/** A quiet inline link. Navy text (15.72:1) with a brand-coloured underline. */
export function TextLink({
  href,
  children,
  onDark = false,
}: {
  href: string;
  children: ReactNode;
  onDark?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-1.5 text-[16px] font-medium ${
        onDark ? "text-white" : "text-navy"
      }`}
    >
      <span
        className={`border-b-2 pb-0.5 transition-colors ${
          onDark ? "border-white/50 group-hover:border-white" : "border-brand group-hover:border-navy"
        }`}
      >
        {children}
      </span>
      <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5">
        &rarr;
      </span>
    </Link>
  );
}

/* --- Layout -------------------------------------------------------------------- */

export function Container({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-[1200px] px-6 lg:px-10 ${className}`}>{children}</div>
  );
}

/** A small label above a headline, marked with a brand-coloured rule. */
export function Kicker({ children, onDark = false }: { children: ReactNode; onDark?: boolean }) {
  return (
    <p
      className={`inline-flex items-center gap-2.5 text-[13px] font-semibold tracking-wide ${
        onDark ? "text-on-navy" : "text-steel"
      }`}
    >
      <span className="h-px w-6 bg-brand" aria-hidden />
      {children}
    </p>
  );
}

export function SectionHeading({
  kicker,
  title,
  lede,
  align = "left",
  onDark = false,
}: {
  kicker?: string;
  title: ReactNode;
  lede?: ReactNode;
  align?: "left" | "center";
  onDark?: boolean;
}) {
  const alignment = align === "center" ? "mx-auto max-w-3xl text-center" : "max-w-3xl";
  return (
    <div className={alignment}>
      {kicker && <Kicker onDark={onDark}>{kicker}</Kicker>}
      <h2 className={`serif h-section mt-4 ${onDark ? "!text-white" : ""}`}>{title}</h2>
      {lede && (
        <p
          className={`measure-wide mt-5 text-[1.0625rem] leading-relaxed lg:text-[1.1875rem] ${
            align === "center" ? "mx-auto" : ""
          } ${onDark ? "text-on-navy" : "text-body"}`}
        >
          {lede}
        </p>
      )}
    </div>
  );
}

/* --- Status ---------------------------------------------------------------------- */

export function StatusDot({ tone }: { tone: "ok" | "warn" | "faint" | "bad" }) {
  const color = { ok: "bg-ok", warn: "bg-warn", faint: "bg-faint", bad: "bg-bad" }[tone];
  return <span className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${color}`} aria-hidden />;
}

export function StatusLabel({
  tone,
  children,
}: {
  tone: "ok" | "warn" | "faint" | "bad";
  children: ReactNode;
}) {
  const color = { ok: "text-ok", warn: "text-warn", faint: "text-faint", bad: "text-bad" }[tone];
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-medium ${color}`}>
      <StatusDot tone={tone} />
      {children}
    </span>
  );
}
