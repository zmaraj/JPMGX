import Link from "next/link";
import { EquipmentArt, FlowArt, HeroBackdrop, PhotoSlot, StepArt } from "@/components/art";
import { Counter } from "@/components/Counter";
import { Reveal } from "@/components/Reveal";
import { LiveDemo } from "@/components/LiveDemo";
import { Eyebrow, PrimaryLink, SecondaryLink, Section } from "@/components/ui";
import { EXAMPLES } from "@/lib/examples";

const STEPS = [
  {
    name: "We listen",
    body: "Tell us what's happening in your own words, or add a photo. We work out which calculation fits, and anything you haven't told us is left blank instead of invented.",
  },
  {
    name: "We lay it out",
    body: "You see exactly what is about to be calculated: the numbers, their units, and the formula. Nothing runs until you say it looks right.",
  },
  {
    name: "We do the math",
    body: "Tested software runs the calculation, not guesswork. The same numbers in always give you the same answer out.",
  },
  {
    name: "We check it",
    body: "Every result is worked out a second way and measured against real-world limits. If it doesn't hold up, we don't hand it to you as an answer.",
  },
  {
    name: "You decide",
    body: "Approve it, reject it, or ask for changes. We keep a plain record of what happened so you can look back any time.",
  },
];

const PROMISES = [
  {
    title: "The problem picks the tool.",
    body: "We match your situation to the right calculation. If nothing fits yet, we tell you instead of forcing an answer.",
  },
  {
    title: "We check our own work.",
    body: "Every result gets worked out a second way. When we can't be sure about something, we say so rather than guess.",
  },
  {
    title: "You have the final say.",
    body: "Nothing is final until you decide, and we keep a clear record of what was approved.",
  },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-b from-sky via-sky/70 to-wash">
        <HeroBackdrop />

        <section className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 pb-16 pt-20 lg:grid-cols-[1.05fr_1fr]">
          <Reveal>
            <Eyebrow>Engineering answers you can check</Eyebrow>
            <h1 className="mt-5 font-display text-[clamp(2.4rem,5.2vw,3.4rem)] font-semibold leading-[1.05] tracking-tight text-ink">
              Describe your problem.{" "}
              <span className="relative whitespace-nowrap">
                We&rsquo;ll do the math.
                <svg
                  className="absolute -bottom-2 left-0 w-full"
                  height="10"
                  viewBox="0 0 240 10"
                  preserveAspectRatio="none"
                  aria-hidden
                >
                  <path
                    d="M2 7c40-4 74-5 118-4s78 3 118 1"
                    fill="none"
                    stroke="#d98e4a"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p className="mt-7 max-w-xl text-lg text-muted">
              Type it in plain language, or add a photo. We pick the right calculation, run the
              numbers, and show our work so you can check it yourself. Nothing is final until you
              say so.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <PrimaryLink href="/start">Get started</PrimaryLink>
              <SecondaryLink href="#how-it-works">See how it works</SecondaryLink>
            </div>
            <p className="mt-6 text-sm text-faint">
              Free to try. No account needed.
            </p>
          </Reveal>

          <Reveal delay={120} className="float-slow">
            <LiveDemo />
          </Reveal>
        </section>

        <div className="relative border-t border-sky-deep/70">
          <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 sm:grid-cols-3">
            {[
              { value: <Counter to={6} />, label: "Kinds of problems we can help with today" },
              { value: <Counter to={2} suffix="x" />, label: "Every answer is calculated, then checked a second way" },
              { value: "You", label: "Decide what happens next, every single time" },
            ].map((stat, i) => (
              <Reveal key={stat.label} delay={i * 110}>
                <p className="font-display text-[40px] font-semibold leading-none tracking-tight text-accent">
                  {stat.value}
                </p>
                <p className="mt-2.5 text-sm text-muted">{stat.label}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>

      {/* What we do */}
      <section className="py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 lg:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <Eyebrow>What we do</Eyebrow>
            <h2 className="mt-3 font-display text-[32px] font-semibold leading-[1.15] tracking-tight text-ink">
              We do the math. We never guess.
            </h2>
            <p className="mt-4 text-[17px] text-muted">
              Computers are great at math and not so great at making sense of a messy, real-world
              description on their own. So we split the job. One step works out what you&rsquo;re
              asking. Tested software handles every calculation.
            </p>
          </Reveal>
          <Reveal delay={120}>
            <div className="rounded-3xl border border-line bg-white p-6">
              <FlowArt className="h-auto w-full" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* How it works */}
      <Section id="how-it-works" eyebrow="How it works" title="Five simple steps">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.name} delay={i * 80}>
              <div className="lift flex h-full flex-col rounded-3xl border border-line bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                    <StepArt step={i} className="h-5 w-5" />
                  </span>
                  <span className="num text-sm font-semibold text-amber-deep">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <p className="mt-5 font-display text-lg font-semibold text-ink">{s.name}</p>
                <p className="mt-2 text-[15px] text-muted">{s.body}</p>
              </div>
            </Reveal>
          ))}
          <Reveal delay={400}>
            <div className="flex h-full flex-col justify-center rounded-3xl bg-accent-soft p-6">
              <p className="font-display text-lg font-semibold text-ink">Ready when you are.</p>
              <p className="mt-2 text-[15px] text-muted">
                The whole thing takes about a minute.
              </p>
              <Link
                href="/start"
                className="group mt-4 inline-flex items-center gap-1.5 text-[15px] font-medium text-accent"
              >
                Start a request
                <span className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden>
                  →
                </span>
              </Link>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* Promises */}
      <Section eyebrow="Why it's different" title="A few things we promise">
        <div className="grid gap-5 md:grid-cols-3">
          {PROMISES.map((p, i) => (
            <Reveal key={p.title} delay={i * 110}>
              <div className="lift h-full rounded-3xl bg-gradient-to-br from-surface to-surface-deep p-7">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-on-surface-line text-on-surface">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M4 12.5l5 5L20 6.5" />
                  </svg>
                </span>
                <p className="mt-5 font-display text-lg font-semibold text-on-surface">{p.title}</p>
                <p className="mt-2 text-[15px] text-on-surface-muted">{p.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* Founder */}
      <Section eyebrow="Who's behind this" title="A note from our founder">
        <div className="grid gap-10 sm:grid-cols-[auto_1fr] sm:items-start">
          <Reveal>
            <div className="aspect-[4/5] w-full max-w-[260px] overflow-hidden rounded-3xl">
              {/* Drop a photo at frontend/public/founder.jpg and add src="/founder.jpg" here. */}
              <PhotoSlot alt="Phil Maraj" initials="PM" />
            </div>
          </Reveal>
          <Reveal delay={120} className="max-w-2xl">
            <p className="font-display text-xl font-semibold text-ink">Phil Maraj</p>
            <p className="text-sm text-faint">Founder, AGX Technologies</p>
            <p className="mt-5 text-[17px] text-muted">
              Engineers already have a careful way of solving problems: propose an answer, calculate
              it, check it, then get it approved. Phil started AGX Technologies to bring that same
              discipline to everyday software, so every answer you get can be checked instead of
              just trusted.
            </p>
          </Reveal>
        </div>
      </Section>

      {/* Applications */}
      <Section
        id="applications"
        eyebrow="What we can help with today"
        title="Try one of these, or write your own"
        intro="We only take on a problem when we have a tested, reliable way to solve it. Pick an example below to see it in action."
      >
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {EXAMPLES.map((e, i) => (
            <Reveal key={e.id} delay={i * 70}>
              <Link
                href={`/start?example=${e.id}`}
                className="lift group flex h-full flex-col rounded-3xl border border-line bg-white p-6 hover:border-accent"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent transition-colors duration-200 group-hover:bg-accent group-hover:text-white">
                  <EquipmentArt modelId={e.id} className="h-6 w-6" />
                </span>
                <p className="mt-5 text-xs font-medium text-amber-deep">{e.area}</p>
                <p className="mt-1.5 font-display text-[17px] font-semibold text-ink">{e.title}</p>
                <p className="mt-2 flex-1 text-sm text-muted">{e.blurb}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-accent">
                  Try it
                  <span className="transition-transform duration-200 group-hover:translate-x-1" aria-hidden>
                    →
                  </span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>

        <Reveal delay={120}>
          <div className="mt-6 rounded-3xl border border-dashed border-[#d5dbe5] bg-amber-soft/50 p-7">
            <p className="text-sm font-semibold text-ink">Coming soon</p>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              We&rsquo;re also working on cooling studies for data centers, research data capture for
              pharmaceutical teams, and scheduling tools for legal teams. Each one needs its own
              tested calculation before we turn it on.
            </p>
          </div>
        </Reveal>
      </Section>

      {/* Closing */}
      <section className="bg-sky py-20">
        <Reveal className="mx-auto max-w-3xl px-6 text-center">
          <h2 className="font-display text-[32px] font-semibold leading-[1.15] tracking-tight text-ink">
            Everything in one place
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-[17px] text-muted">
            Every request gets its own page: what we understood, the numbers used, the result, every
            check we ran, and your decision. Come back and look it over any time.
          </p>
          <div className="mt-8 flex justify-center">
            <PrimaryLink href="/start">Get started</PrimaryLink>
          </div>
        </Reveal>
      </section>
    </>
  );
}
