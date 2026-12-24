# Frontend redesign — PDJRC-01

Response to the AGX Technologies frontend redesign directive. This records what was
built, what was verified, and what the directive asks for that is **not** delivered here.

## Baseline (Stage 01)

| | |
|---|---|
| Source commit | `c7c8703` on `main` |
| Backend tests before any change | **134 passed, 1 skipped** (135 total) |
| Skip reason | optional OCR dependency not installed |
| Python / Node | 3.14.2 / 22.15.1 |
| FastAPI / Pydantic | 0.168.4 / 2.14.4 |

The directive's stated figures were reproduced exactly. No calculation model, verification
routine, API endpoint or test was modified.

## What changed

### Site architecture (§6, §7)

The corporate site and the product application are now separate experiences with their
own chrome, under one brand.

```
app/(site)/        AGX corporate       SiteHeader + SiteFooter
  /  /platform  /industries  /industries/[slug]  /research
  /company  /contact  /legal/{privacy,terms,security}

app/jpmgx/         JPMGX product       AppHeader, denser utilitarian chrome
  /jpmgx  /jpmgx/start  /jpmgx/runs  /jpmgx/runs/[id]

app/api/agx/[...path]   same-origin proxy to the calculation service
```

`/start`, `/runs` and `/runs/:id` return **308** to their `/jpmgx` equivalents, so existing
links keep working. The working analyse → execute → decide logic was moved, not rewritten.

### Production API connectivity (§23) — a real defect, fixed

`NEXT_PUBLIC_API_URL` defaulted to `http://127.0.0.1:8000`. That value is compiled into the
JavaScript bundle and served to every visitor, so a public deployment told each visitor's
browser to call **their own machine**, where nothing is listening.

The browser now calls this site's own origin. A route handler forwards to `AGX_API_URL`,
which is read **server-side only**. Consequences: the calculation service never has to be
exposed publicly, and cross-origin configuration is no longer needed at all.

Also added: request timeouts on both sides, structured error responses, and the four
environment configurations in `.env.example`. `NEXT_PUBLIC_API_URL` still works as a
local-development override and is documented as unsafe for deployment.

### Design system (§4, §5)

Exactly the specified palette — navy `#10243A`, charcoal `#17212B`, off-white `#F7F7F3`,
white, ice blue `#C7DFEB`, gray `#64717D` — plus derived rule, wash and on-navy values.
Typography is **Source Serif 4** for editorial headlines and **Inter** for everything else,
both SIL Open Font License, self-hosted. Hero headline runs to 88px on desktop.

Removed as explicitly forbidden by §3: gradients, backdrop blur, the decorative dot-grid,
floating and pulsing animation, heavily rounded cards, pill labels, uppercase tracking, and
the off-palette amber accent. Card radius is now 2px.

### Homepage (§8, §9)

All ten sections, as an editorial sequence rather than a stack of feature cards. The hero is
one headline, one supporting line, two actions and a single dominant visual — no cards,
badges or statistics. Industries alternate layout and image proportion instead of repeating
six identical tiles.

### Engineering demonstration (§9.5, §13)

The HVAC compressor case, driven by the real service. Sliders call `POST /simulate`; the
browser never does the arithmetic, so there is still one implementation of the mathematics.
Responses carry a sequence number so a slow reply cannot overwrite a newer one. The chart is
hand-built SVG — a step series for electrical input with the service-calculated average as a
labelled reference line, plus a crosshair readout — rather than a charting dependency.

If the service is unreachable the controls lock and the panel says so. It does not leave
stale numbers on screen as though they were current.

### Workbench (§14)

Three columns on desktop — model and parameters, the request and its visualisation,
calculated results and the decision — with verification, equations and history in a tabbed
lower panel. On narrow screens the columns stack; the desktop grid is not forced onto
mobile. "Print or save as PDF" is wired to the browser's own print path with print styles,
which is a genuinely working export rather than a button that does nothing.

### Honest status reporting (§9.8, §20)

`/platform#capabilities` lists every component with its real state, including four marked
**not built**: time-dependent simulation, 3D visualisation, commercial evaluation, and
accounts and access control. No certification, compliance or independent validation is
claimed anywhere.

## Verification — actual results

| Check | Result |
|---|---|
| Backend `pytest` | **134 passed, 1 skipped** — unchanged from baseline |
| `npm run lint` | clean |
| `npm run build` | clean, 21 routes |
| All 14 routes | HTTP 200 |
| `/start`, `/runs` | 308 → `/jpmgx/…` |
| Proxy GET | `/api/agx/health` 200, body passed through |
| Proxy JSON POST | `/simulate` returns correct outputs, 7 checks pass |
| Proxy multipart | `/analyze` with a file attachment: 4 values read, SHA-256 recorded |
| Proxy error shape | 422 keeps `{"error","field"}` so forms still highlight the right input |
| Full lifecycle via proxy | analyze → execute → approve, events `created, executed, approve` |
| Service unreachable | **503** `{"error","code":"upstream_unreachable"}`; pages still render |
| Mobile layout | no bare `w-[…px]` wider than the viewport; every multi-column grid stacks by default |
| Accessibility | `prefers-reduced-motion` honoured; `<noscript>` reveals content without JS |

Not tested: real iPhone Safari and Android Chrome hardware (§17 asks for these). Layout was
verified by inspecting breakpoint rules and overflow risks, not on physical devices.

## Not delivered, and why

### Photography (§10) — blocked

The directive requires authentic licensed photography and prohibits AI-generated
photographs. **I cannot source licensed photographs**, and generating them is forbidden. So
the infrastructure is built and the images are outstanding:

- `components/Photograph.tsx` publishes a cleared asset with responsive sizes and lazy
  loading; where none exists it renders a marked frame naming the photograph required.
- `registries/asset_licenses/photographs.json` records source, copyright, licence and
  attribution per asset. **An asset with no cleared entry is never published** — the
  component cannot be made to show an unlicensed image by accident.

Eleven slots await photographs: `hero`, `what-we-do`, `platform-detail`, `founder`,
`demo-compressor`, the five `industry-*` slots, and `equipment-*` per model. Each slot's
brief is in the page source and in `lib/industries.ts`.

### Manufacturer logos (§11) — blocked

Same position. `registries/asset_licenses/logos.json` and `getLogo()` exist, with
`relationship` defaulting to `none` and `usage_authorized` requiring a person to confirm it
against the manufacturer's brand guidelines. No logo is displayed anywhere, because none has
been cleared. Recreating a logo by generation is prohibited and was not done.

### Product screenshots (§12) — replaced with something better

§12 asks for screenshots of the running software and forbids fictional ones. I cannot
capture screen images. Rather than draw a picture of an interface, the "Meet JPMGX" panel
reads a real model's published contract from the running service at request time — its
declared inputs and ranges, governing equations, assumptions, and its own statement of what
it does not determine. It cannot drift from the software and depicts nothing unimplemented.

### Contact form

There is no contact endpoint in the backend. §3 forbids non-functional controls, so the
contact page offers the route that genuinely works (submitting through the workbench) plus
an email address when `NEXT_PUBLIC_CONTACT_EMAIL` is set. No address, telephone number or
postal address was invented.

### Legal pages

Privacy, Terms and Security describe what this release **actually does**, verified against
the source, each opening with a notice that it is a factual description and not a finalised
legal instrument. Fabricating policy text would be worse than having none. The Security page
states plainly what is absent: no authentication, no client data separation, no production
database, no encryption at rest, no backup procedure, no rate limiting.

### Research section (§9.7)

No publication, paper, case study or research finding is listed. The section presents method
notes for the six models that exist, with equations and limits read live from the service.
§9.7 forbids inventing publications, and there are none to report.

### Everything in the development directive (§21–§36) — out of scope here

AG-01, MCCP, DMV40, PROMX12, MSSL, the AFL/AFLL registries, Laplace and Heaviside
intelligence, ASDT simulation, PDAVI-01 3D visualisation, Meridian, TRUE HTML DLCTA,
ITW/W20, BVA, MLAE, EVAL, pricing, authentication and CI/CD are **not implemented**.

This is deliberate, and the directive requires it. §3.4 says *"do not invent the names,
purposes or implementation status of undocumented DMV40 components"*; §4 says *"do not invent
missing AFL or AFLL definitions"*; §33 repeats both. The authoritative definitions are not in
this repository and were not supplied, so building them would mean fabricating the very
specifications the directive forbids fabricating. §35 further states that the V5.1 roadmap
*"does not independently authorize implementation or expenditure"*, and that existing version
freezes stand until explicitly lifted.

Recovering those definitions (Stage 02) is the prerequisite, and it needs the authoritative
records, not a coding agent's guess.

## Dependencies

Added `@fontsource-variable/source-serif-4` and `@fontsource-variable/inter` (both OFL).
Removed `geist` and `@fontsource-variable/bricolage-grotesque`. No charting, animation or UI
library was introduced; the chart and the navigation are built from the existing stack, per
§16's instruction not to add dependencies for visual effect alone.

---

# Refinement — PDJRC V2.1

Second pass. Architectural separation, navigation structure, mathematical
functionality and backend integration were preserved; nothing was rebuilt that worked.

## Brand theme (§1–§3)

The full palette was adopted and centralised in `globals.css`. **Contrast was measured
rather than assumed**, and it changed two decisions:

| Combination | Ratio | Outcome |
|---|---|---|
| `#10243A` on `#8097BC` — the specified primary button | **5.29:1** | passes, used as specified |
| White on `#8097BC` | **2.97:1** | fails, never used for text (§1's own caution, confirmed) |
| `#8097BC` as link or body text on white | **2.97:1** | fails, so links use navy with a brand underline |
| `#607BA3` as small label text | 4.32:1 | short of 4.5, darkened to `#566E94` (5.18:1) |

§1 lists "Links" as a brand-colour use. `#8097BC` is not legible as small text, so the
brand colour carries identity as a **surface** — button fills, borders, rules, chart
marks, active states, section backgrounds — while text and links use navy at 15.72:1.
`#607BA3` is retained for non-text use, where contrast rules do not apply. Every text
colour now clears 4.5:1 on white, off-white and the pale panel.

Typography: Source Serif 4 retained for headings with the specified responsive scale
(hero clamps 38→88px, sections 32→52px). DM Sans for corporate body and navigation at
18px/1.65, `#344054`, measure capped near 65 characters. Inter is kept for the
engineering application.

## Buttons, dropdowns, header (§7–§9)

8px radius throughout, 44px minimum touch target, four variants including two for use
over photography. Dropdowns and form controls are white on a 1px `#B7C6DA` border with
an 8px radius, a rotating chevron, pale hover, a brand focus ring, and native mobile
select behaviour intact. The menu closes on selection, on Escape and on outside click.

## Homepage (§4, §11–§14)

The two paragraphs named in §4 were removed and replaced with the supplied copy
verbatim, under "From complex systems to better decisions." with a "Discover our
approach" link. Defensive phrasing was rewritten across the industry summaries and the
trust section; the public homepage no longer repeats what JPMGX cannot do, and those
statements now live on the platform, research and legal pages instead.

Sequence consolidated from ten sections to **seven**. §11 states the live model contract
"is not sufficiently engaging" as the product introduction, so the running interactive
application moved into the showcase — which made §14's separate HVAC section a
duplicate of it. Merging the two is what §14 asks for in substance ("reduce unnecessary
scrolling"), and the technical contract is now behind an expandable panel underneath,
as §11 requires.

New components: `HeroMedia.tsx`, `ProductShowcase.tsx`, `IndustryShowcase.tsx`,
`Schematic.tsx`. `ProductPreview.tsx` was removed, superseded.

## Trust language (§15)

The separate algebraic recomputation is no longer called independent verification
anywhere in the product. It is described as an **internal consistency check**, and the
platform capability row is renamed accordingly. Remaining uses of "independent" are all
disclaimers ("have not been independently validated by a third party"). The homepage no
longer makes a data-protection claim at all; the absence of authentication and client
separation is stated on `/legal/security` and in the workbench.

## Proxy hardening (§16)

A same-origin proxy is not authentication, so the proxy now refuses anything outside an
explicit allowlist of eleven upstream routes, scoped by method. `/docs`, `/openapi.json`
and `/ms/run` are reachable on the service but deliberately not exposed. The comment
above the allowlist records that `GET /runs` must be removed for any deployment carrying
confidential work until access control exists.

## Verification — measured results

| Check | Result |
|---|---|
| Backend `pytest` | **134 passed, 1 skipped** — unchanged |
| `npm run lint` | clean |
| `npm run build` | clean, 21 routes |
| All 14 pages | HTTP 200 |
| Proxy allowlist — permitted | health, models, models/{id}, domains, runs, simulate all 200 |
| Proxy allowlist — refused | `/docs`, `/openapi.json`, `/ms/run`, POST to a GET-only route → 404 `route_not_permitted` |
| HVAC demonstration | live `/simulate` returns correct outputs, 7 checks pass |
| §10 — production HTML | zero occurrences of "PHOTOGRAPH", "registries/asset_licenses" or developer text on `/`, `/platform`, `/industries/hvac` |
| §10 — development | sourcing brief and registry path still shown, so the workflow is preserved |
| Fonts | DM Sans, Source Serif 4 and Inter all bundled and served |
| Palette in served CSS | all seven brand values present |
| Mobile | no bare over-wide widths; every multi-column grid breakpoint-scoped |
| Motion | two reduced-motion blocks, `<noscript>` guard, and a failsafe timer so a stalled observer cannot leave content hidden |

## Still outstanding

**Photography and video (§6, §10) remain unresolved, and this is the one requirement
not met.** Licensed footage and photographs cannot be sourced from here, and §6 and §10
forbid generating them. §10 also forbids publishing placeholders or exposing developer
messages publicly, which the previous pass did. Both are now satisfied the only way left:

- Developer text is gated behind `NODE_ENV=development` and verified absent from the
  production build.
- Public pages fall back to §10's sanctioned alternative — "an authorized technical
  diagram or a simpler editorial layout". `Schematic.tsx` draws the equipment each model
  applies to, captioned as a schematic and never framed as photography. The hero uses a
  composed navy editorial field.
- `HeroMedia` implements the full §6 video specification regardless — muted autoplay,
  `playsInline`, loop, poster, visible pause control, reduced-motion handling, static
  fallback on refused autoplay, no layout shift. Adding a cleared entry to
  `registries/asset_licenses/photographs.json` switches it on with no layout change.

**Eleven photographic slots and one video slot are still empty.** Until they are filled
the site shows diagrams where it should show equipment. §19.16 says the frontend is not
complete while public-facing placeholders remain; there are none, but there are also no
photographs, and that gap is real.

**Not performed, and not claimed:** physical iPhone Safari and Android Chrome testing
(§19.14) and desktop/mobile screenshot capture (§19.15). Responsive behaviour was
checked by auditing breakpoint rules and overflow, which §19 is explicit is not the same
thing as testing on a device.

---

# V3.1 — Mathematics in motion

The hero background now renders animated mathematics. Everything from the earlier
directives is preserved; the only change to existing behaviour is that the hero's
static editorial field was replaced by the animation, and the pause control now governs
whichever background is active.

> **Version note.** This directive asks to preserve "all requirements of the V3.0
> directive". No V3.0 was supplied to me — what I hold is the original redesign
> directive and V2.1 — so those are what has been preserved. If a V3.0 exists, send it
> and I will reconcile against it.

## What was built

`components/AnimatedHeroBackground.tsx`, integrated into `HeroMedia.tsx`.

Five layers, as §4 specifies:

| Layer | Content | Technique |
|---|---|---|
| 1 | Wave surface in perspective, layered contour rings | Canvas 2D |
| 2 | Equations and matrices drifting horizontally and diagonally | KaTeX → DOM |
| 3 | Constants and computed readouts | KaTeX → DOM |
| 4 | Vector field, live damped step response | Canvas 2D |
| 5 | Headline, supporting line, calls to action | parent, stationary |

**Architecture.** Canvas 2D for the field layers, as §6 prefers — nothing here needs 3D.
Equations are typeset **once** on mount and cached as HTML; during animation only
`transform` and `opacity` are written, directly to the DOM nodes. React performs **zero
re-renders per frame**, and the moves composite on the GPU.

**KaTeX is dynamically imported**, so it never blocks first paint — verified to sit in
its own 260 KB async chunk rather than the initial bundle. The canvas layers start
immediately and the equations fade in once typesetting finishes. If KaTeX fails to load
the field layers carry the hero on their own.

Parallax comes from three depth bands with different opacity, scale and speed. Density is
weighted toward the right on desktop with a `destination-out` gradient (§5), and a navy
gradient sits behind the headline for readability.

## Mathematical content (§3)

`lib/mathContent.ts` — 36 expressions across calculus, linear algebra, ODEs and PDEs,
Laplace analysis, Heaviside operational calculus, Fourier analysis, electrical,
transmission lines, electromagnetics, mechanical, thermodynamics, control systems,
probability and optimization. Public textbook mathematics only; no proprietary algorithm
and no client data.

14 constants at their accepted values, with the SI defining constants exact.

Eight readouts. **Six were run against the platform's own models and corrected to the
values the service actually returns** — my first drafts of two were wrong:

| Readout | Drafted | Actual | Source |
|---|---|---|---|
| `d_LOS` | 391.2 km | **448.1 km** | `radio_horizon_v1`, 10 668 m and a 30 m mast |
| `T/W` | 1.24 at 3800 RPM | **1.22 at 5800 RPM** | `drone_hover_v1`, 1 kg (3800 RPM gives 0.53) |

The damping ratio and natural frequency are standard illustrative control values and are
labelled as such in the source, not presented as model output.

## A correctness check that found a real bug

`npm run check:math` typesets every expression, constant and readout with
`throwOnError` and `strict: "error"`. It immediately caught one: the duty unit `%` is
LaTeX's comment character, so **"duty = 30.0 %" would have rendered as "duty = 30.0"**
with the unit silently swallowed. Escaped to `\%`. All 58 items now typeset cleanly.

A parser cannot judge whether physics is right — that was reviewed by hand — but it does
catch malformed LaTeX before it reaches the page as an error glyph.

## Verification — measured

| Check | Result |
|---|---|
| `npm run check:math` | **58 items, all typeset cleanly** (36 expressions, 14 constants, 8 readouts) |
| `npm run lint` | clean |
| `npm run build` | clean, 21 routes |
| Backend `pytest` | **134 passed, 1 skipped** — unchanged |
| All 13 pages | HTTP 200 |
| Proxy allowlist | `/health` 200, `/docs` 404 — unchanged |
| HVAC demonstration | live `/simulate` correct, 7 checks pass |
| KaTeX placement | isolated 260 KB async chunk, absent from the initial bundle |
| Background inertness | one `pointer-events-none` host wrapping the canvas and both DOM layers; no pointer handlers on either; pointer listener is on `window` and `passive` |
| Dev perf readout | present in development, **0 occurrences in production HTML** |
| §10 still holds | 0 occurrences of developer text or registry paths in production |

§6 requirement list, each confirmed present in source: `requestAnimationFrame` loop,
`ResizeObserver`, device-pixel-ratio handling capped at 2 (1.5 on mobile), pause honoured
inside the loop, reduced-motion static frame, `visibilitychange` suspension,
`cancelAnimationFrame` and observer/listener teardown on unmount.

Per-frame work, counted from the source: desktop draws 16 surface polylines, 7 contour
rings, a 52 px vector grid and a 120-point response trace, and moves 25 DOM nodes.
Mobile drops to 10 polylines, 4 rings, a 64 px grid and 11 nodes.

## Deliverables I could not produce

§9 asks for a screen recording, desktop and mobile screenshots, actual performance
measurements and browser test results. **I cannot capture video or screenshots, and I
cannot drive a real browser**, so none of those four were produced and none should be
taken as delivered.

What I did instead, so the measurements are one step away rather than absent: the hero
carries a **development-only frame-time readout** showing live fps and milliseconds
beside the pause control. Run `npm run dev`, open the homepage, and it reports real
numbers from the actual device — including on a phone over the network address. It is
compiled out of production, verified above.

The figures above are therefore either statically measured (bundle sizes, chunk
placement, draw counts) or functional results from the running server. No frame rate is
claimed, because I have not observed one.

## Still outstanding from earlier directives

Photography and video remain unsupplied — eleven photo slots and one video slot. The
animated hero means the homepage no longer depends on hero footage, but the industry and
section slots still show schematics where photographs belong. Physical iPhone Safari and
Android Chrome testing has still not been performed.

---

# V3.0 + V3.2

V3.0 arrived with V3.2, so both are addressed here. No redesign was performed; the
palette, typography, navigation and animation architecture are unchanged.

## V3.2 — animation refinement

Applied exactly as specified, plus three defects the directive's section 8 pointed at:

| Item | Change |
|---|---|
| §1 speed | `0.012` → `0.002`, a 83% reduction |
| §2 brightness | `DEPTH` opacities now 0.35 / 0.65 / 0.95; expressions pure white |
| §3 size | `.agx-eq` 1.45rem (1.125rem mobile), `.agx-num` 1.125rem (0.95rem mobile) |
| §4 masking | Canvas weighting clears by 55% of width instead of 72%; the DOM scrim is now a localised gradient reaching zero at 62%, replacing two full-width navy washes |
| §5 density | 12 expressions and 7 readouts on desktop, 6 and 3 on mobile |

**§5 measured widths.** Equations are now measured with `getBoundingClientRect`, with
the depth scale divided back out to recover the untransformed size. Expressions and
readouts are then laid out as **one** set of vertical lanes sized in proportion to each
item's measured height, so two moving items can never occupy the same band. The
diagonal drift was converted from a fraction of viewport height to a bounded ±7px so it
cannot breach lane spacing. Measurement re-runs on `document.fonts.ready`, because
measuring before KaTeX's own fonts load returns fallback metrics and misplaces the lanes.

**Three real defects fixed under §8:**

1. **Pause did not stop the pointer parallax.** The easing ran regardless, so a paused
   hero still drifted with the mouse. Now gated on the pause flag.
2. **Reduced motion did not redraw after a resize.** The single static frame was drawn
   once; resizing left it stretched and stale. `resize()` now re-renders it.
3. **The development readout called `setState` on every frame** — precisely the waste
   §8 warns about. Throttled to four times a second.

## V3.0 — targeted improvements

**§3 clipped schematic — diagnosis confirmed.** The approval circle sits at `cx=278`
with `r=10`, reaching x=288 in a 280-unit box, and its label reached x≈305. The process
drawing now uses `viewBox="0 0 320 190"`; the other six get `"-8 -8 296 206"` for eight
units of padding on each side. `preserveAspectRatio="xMidYMid meet"` is set throughout.

The caption moved out of an absolutely-positioned overlay into a `<figcaption>` below the
drawing. The duplication was an accessibility one: the SVG carried an `aria-label` saying
the same thing as the caption, so it was announced twice. With a caption shown the
graphic is now `aria-hidden` and the figure/figcaption pairing carries the name.
**Verified in the production HTML: exactly one visible `<figcaption>`.**

**§6 application header** rebuilt at 80px with a 28-36px navigation gap, "Powered by AGX
Technologies" under the wordmark, centred navigation separated from the brand by a rule,
"New request" as a primary steel-blue button, and "Back to AGX Technologies" replacing
the lowercase `agxtechnologies` link. Mobile keeps the brand and the primary action on
one row with navigation in a collapsible panel.

**§7 industry catalogue.** `lib/industryCatalogue.ts` — **42 sectors, verified unique
ids**, grouped into the five specified groups, each with search synonyms and, where
useful, equipment categories. 16 map to a computational domain; **26 have none and route
to a custom assessment**. Every `domainIds` value was checked against the live registry
and matches exactly (`aerospace, fluids, hvac, power, surveillance`).

**§8 searchable selector.** `IndustrySelect.tsx` is a combobox shown immediately as
section 1 of the form — the "Not sure what kind of problem this is?" gate is gone. It
searches names and synonyms with ranked scoring, groups results under sector headings,
and supports arrows, Enter, Escape, Home and End with `aria-activedescendant` and
scroll-into-view.

**§9 and §14 custom requests, with backend support first.** A `custom_requests` table,
`POST/GET /custom-requests`, and `/jpmgx/requests/[id]`. The separation §14 demands is
enforced and tested: an intake industry id is stored only on the custom request and is
never written into `runs.domain_id`. The confirmation page shows no model, no result and
no verification, because none exists.

**§10 form** restructured into the six specified sections with a review summary.
Unimplemented outputs are marked "Not built yet". The submit action reads "Submit
engineering request" for custom requests, never "Get my results".

**§11 styling** — all ten remaining `rounded-[2px]` occurrences replaced, and the
application's primary buttons moved from a navy fill to the brand fill with navy text,
matching the corporate buttons.

**§12 upload** — "Add supporting files", drag and drop, camera capture as a separate
mobile control, and **files beyond the limit are reported rather than silently dropped**,
which the previous `.slice(0, 5)` did.

**§13 service states** — loading, ready, and unavailable are now distinct. A failed
`/domains` request is reported as an outage with a retry, not converted into an empty
list. The industry catalogue stays usable while the service is down.

## Verification — measured

| Check | Result |
|---|---|
| Backend `pytest` | **142 passed, 1 skipped** (was 134; 8 new custom-request tests) |
| `npx tsc --noEmit` | clean |
| `npm run lint` | clean |
| `npm run build` | clean, 22 routes |
| `npm run check:math` | 58 items, all typeset cleanly |
| All 14 pages | HTTP 200 |
| Custom request end to end | `REQ-…` created through the proxy, state `RECEIVED_FOR_ASSESSMENT`, one append-only event, detail page 200, and no result/model/verification on the record |
| §14 separation | `domain_id=academic-scheduling` → 422 `Unknown domain`; the qualified path still routes `hvac` → `cycling_v1` |
| Proxy allowlist | custom-request routes permitted; `/docs` still 404 |
| §3 schematic | `0 0 320 190` for the process drawing, `-8 -8 296 206` elsewhere, one visible `<figcaption>` |
| §6 header | "Powered by AGX Technologies" and "Back to AGX Technologies" present; `agxtechnologies` gone |
| Catalogue | 42 entries, 42 unique ids, all domain ids match the backend |
| §10 placeholders | zero developer text in production HTML |

## Delivery evidence I could not produce

§17 and V3.2 §9 ask for desktop, mobile, header and request-page screenshots and a
screen recording. **I cannot capture screenshots or video, and cannot drive a browser**,
so none were produced. The development frame-time readout in the hero remains the way to
obtain real performance figures on an actual device.

§16 asks for testing at 375/390/430/768/1024/1440/1920px and on real iPhone Safari and
Android Chrome. **Those were not performed.** Responsive behaviour was checked by
auditing breakpoint rules and overflow, which is not the same thing and is not offered
as a substitute.

Photographs remain unsupplied, so §4's asset library is still empty and §5's photographic
presentation cannot be judged. The industry detail pages now fall back to the relevant
schematic rather than rendering an empty band.
