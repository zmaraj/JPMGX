import Link from "next/link";

export function Footer() {
  return (
    <footer className="bg-gradient-to-br from-surface to-surface-deep">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-on-surface-line text-[13px] font-semibold text-on-surface">
              AG
            </span>
            <p className="font-display text-base font-semibold text-on-surface">AGX Technologies</p>
          </div>
          <p className="mt-3 max-w-sm text-sm text-on-surface-muted">
            We turn a plain description of a problem into a checked, calculated answer.
          </p>
        </div>
        <div className="text-sm">
          <p className="font-medium text-on-surface">Product</p>
          <ul className="mt-3 space-y-2.5 text-on-surface-muted">
            <li><Link className="transition-colors hover:text-on-surface" href="/start">Start a request</Link></li>
            <li><Link className="transition-colors hover:text-on-surface" href="/runs">Your requests</Link></li>
            <li><Link className="transition-colors hover:text-on-surface" href="/platform">What&rsquo;s working today</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-medium text-on-surface">A quick note</p>
          <p className="mt-3 text-on-surface-muted">
            This is an early release. Results come from the numbers you give us. They are not
            measured or independently checked by anyone else, so please don&rsquo;t rely on them for
            anything safety critical.
          </p>
        </div>
      </div>
      <div className="border-t border-on-surface-line">
        <div className="mx-auto max-w-6xl px-6 py-5 text-xs text-on-surface-muted">
          AGX Technologies
        </div>
      </div>
    </footer>
  );
}
