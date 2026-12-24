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
