# Visual v2 foundation: handoff (1 Dec 2026)

Branch `claude/visual-v2-foundation`, cut from `claude/stage1-candidate`
(b27cea3). This is a WORK-IN-PROGRESS commit: it does not typecheck or pass
`pnpm lines` yet (section 5 says exactly why and how to fix it). Nothing was
pushed anywhere else; no pull request; nothing deployed.

Read first: the original brief (in the controller's task), then this file.
Push only to this branch. Never touch `claude/quirky-wozniak-b7xkvr` or
`claude/stage1-candidate`.

## 1. The owner's ruling (still to be written into LEDGER.md, step R1)

"Ink, paper and grey only" is REPLACED by "Visual v2": an ink-and-paper base
plus ONE brand accent, status colours and a chart palette. Everything else in
the rules stays (80-character lines, type tokens, 44 px targets, Money in
fils, Hide amounts, no Date.now, British spelling, never "approved", English
and Arabic for every string, no purple, no gradients as decoration, no glass,
no glow, no emoji, never name a competitor).

## 2. Design decisions taken

### Colour (DONE, in `apps/web/src/theme/tokens.css`, all four themes)
- Base: ink `#10151c`, paper canvas `#f4f6f8`, white cards.
- Accent: "viridian", a deep green with a little blue in it (greener and
  deeper than a stock teal, banknote-like). Ramp `--color-viridian-50` to
  `-900`; the primary is `-600` `#0b6b57` (6.45:1 on white).
  Dark themes use `#4fbfa3` as the fill with dark ink text on it.
- DECISION: the existing `--color-accent` family (was ink) now IS the brand.
  So every primary button, active state, focus ring and checked control in
  the whole app turned viridian in one step. `--color-brand` and the new
  `--color-ink` stay ink (wordmark, anything that must stay ink).
  New: `--color-accent-text` (accent as text), `--color-accent-soft` and
  `--color-accent-tint` (tint surfaces), `--color-accent-line` (tint border).
- Status: `--color-positive`, `--color-attention`, `--color-critical`,
  `--color-info`, each with `-line` (border) and `-tint` (surface). The old
  names (`danger`, `danger-soft`, `warning`, `warning-bg`, `success`,
  `success-soft`) are kept with the SAME hex (a test holds them equal).
  `--color-info` changed from grey to blue.
- Charts: `--color-chart-1` to `-6` in a FIXED order (viridian, ochre, blue,
  clay, ink-navy, slate; dark themes have their own steps),
  `--color-chart-seq-1` to `-5` (one hue, light to dark; reversed in dark),
  `--color-chart-grid`, `--color-chart-axis`.
- Surfaces: `--color-bg` / `--color-canvas` (page), `--color-surface` /
  `--color-surface-1` (card), `--color-surface-2` (inset), `--color-raised`
  (menu).
- Elevation: `--elev-1`, `--elev-2`, `--elev-3` (soft layered shadows in
  light; a hairline ring on a lighter surface in dark, Sunlit and OLED) and
  `--card-line` (the faint edge every card carries).
- Radius: `--radius-control` 8, `--radius-panel` 12, `--radius-card` 14,
  `--radius-card-lg` 16, `--radius-lg` 20, `--radius-pill`.
- Avatars and decorative hues: `--color-avatar-1` to `-8` (tints) with
  `--color-avatar-ink-1` to `-8` (deep ink of the same hue): viridian,
  ochre, blue, clay, slate, sand, sea, olive. The old `avatar-c*` preview set
  and the `?avatars=colour` switch were removed.

### Gates for the colour system (DONE, all passing)
- `node scripts/palette-check.mjs` (new): chart palette, 4 themes. Each
  colour 3:1 on surface and canvas; neighbours in the order 8 or more apart
  for protanopia and deuteranopia and 15 for full sight; any two 4 (colour
  blind) and 9 (full sight); sequential ramp monotone. Honest limit: the
  all-pairs colour-blind minimum is about 4.5 in light (ochre against clay),
  under the target of 8, so every chart MUST carry a legend with words, gaps
  between marks and a table of its values.
- `scripts/palette-check.test.mjs` (new, runs under `pnpm lines:test`).
- `scripts/contrast-themes.mjs`: pairs extended (139 per theme, all pass).
- `apps/web/scripts/contrast.ts`: `V2_PAIRS` added (476 pairs, 0 failing).
- `apps/web/tests/unit/tokens.test.ts`: the old "ink only, no accent hue"
  test is REPLACED by 11 tests of the new system (base kept, one accent hue
  band 150 to 180 degrees, greys stay grey, status hue bands, no purple or
  magenta hue 262 to 345, old status names equal new, every theme defines
  every token, dark lifts by hairline, palette check passes).
- Pre-existing failures, NOT caused by this branch (they fail on the base
  commit too): `node --test scripts/*.test.mjs` has 3 failures
  (pg-test-files.json out of date, tenant-words baseline `web.zarqan`,
  ci-coverage `@payroll/ai`).

### Icons (DONE: installed; not yet used on screens)
- `lucide-react` 1.70.0, ISC licence, pinned exactly (a release over two
  weeks old was chosen on purpose; the package publishes daily).
- `apps/web/src/ui/kit/icons.ts` is the ONE place that imports from
  `lucide-react`; screens import icons from there. If an icon name in that
  file does not exist in 1.70.0 the typecheck will say so: replace it with
  one that exists (check `node_modules/lucide-react/dist/esm/icons/`).
- Bundle cost is NOT yet measured (step R9). Baseline before any change:
  `dist` 14,919,417 bytes; `route-*.js` 9,692.82 kB (gzip 2,771.08 kB);
  `index-*.js` 488.64 kB (gzip 149.86 kB); `route-*.css` 816,142 bytes;
  `index-*.css` 86,211 bytes.

### Kit (PARTLY DONE) in `apps/web/src/ui/kit/` (export from `index.ts`)
Written by the foundation session (complete, need the line-length fix only):
- `tone.ts`: `KitTone` = accent | positive | attention | critical | info |
  neutral; `KitHue` = viridian | ochre | blue | clay | slate | sand | sea |
  olive (decorative, never a state).
- `kit.module.css`: `.tone` sets `--k-fg`, `--k-line`, `--k-tint` from
  `data-tone` or `data-hue`; all parts read those. Also `.rise` (staggered
  entrance, set `--i`).
- `Card` `{children, variant?: elevated|flat|tinted, tone?, pad?:
  none|sm|md|lg, as?: div|section|article|li, href?, labelledBy?,
  className?, rise?: number}`. `href` makes it a link that lifts on hover.
- `IconChip` `{icon, tone?, hue?, size?: 28|36|44, solid?, className?}`.
- `KitIcon` `{icon, size?, flip?}` (1.75 stroke, aria-hidden).
- `StatusChip` `{tone, children, icon?, size?: sm|md, quiet?}`: icon plus
  word, never colour alone.
- `StatTile` `{label, value, delta?: {text, dir: up|down|flat, tone?},
  sub?, spark?, icon?, tone?, hue?, href?, rise?}` and `Delta {delta}`.
  Pass `<Money/>` as `value` for amounts so Hide amounts masks it.
- `SectionHeader` `{title, id?, level?: 2|3, count?, sub?, action?}`.
- `ProgressBar` `{label, max, value?, tone?, parts?: {id, value, tone?}[],
  size?: sm|md}` (role img with the label sentence).
- `apps/web/src/ui/Avatar.tsx` (upgraded in place): `Avatar {id, name,
  size?: 24|32|40|64|96 | xs|sm|md|lg, photo?, presence?: in|away|out,
  presenceLabel?, className?}` and `AvatarStack {people, max?, size?,
  more?: (n) => ReactNode}`. Old sizes still work (xs 24, sm 28, md 36,
  lg 64). Tinted monogram with its own ink.

Started by two helper agents that were STOPPED MID-WORK (treat as
unreviewed drafts; read each file fully before trusting it):
- `kit/Timeline.tsx` + `Timeline.module.css`, `kit/EmptyArt.tsx` +
  `EmptyArt.module.css`, edits to `ui/templates/Empty.tsx` (new `art`
  prop), `ui/templates/RecordTabs.tsx`, `ui/TabsBar.module.css` and
  `ui/templates/templates.module.css` (tab accent underline, counts,
  empty-state art), tests `tests/unit/kit-timeline.test.tsx`,
  `kit-empty-art.test.tsx`, `kit-tabs.test.tsx`. State unknown: may be
  incomplete; `Timeline`, `EmptyArt` are NOT yet exported from
  `kit/index.ts`.
- `ui/charts/scale.ts` only (pure maths) plus `src/i18n/en/chart.ts` and
  `src/i18n/ar/chart.ts` (check they are registered in the catalogue and
  that the parity test passes). `Donut`, `Area`, `Bars`, `Spark`,
  `ProgressRing`, `Legend`, `ChartTip`, `charts.module.css`, `index.ts`
  and the tests do NOT exist yet.
The intended API for both is in section 6.

### Shell, dashboard, profile, phone (NOT STARTED: design intent only)
- Shell: left rail keeps its 7 entries; every entry has an icon and a
  label; the active entry is an accent pill (`--color-accent-soft` fill,
  `--color-accent-text` label and icon, 8 px radius) instead of the black
  block; count badges become quiet pills. Top bar on `--color-surface` with
  `--elev-1`; the search field on `--color-surface-2` with no border until
  focus. Page canvas `--color-bg`.
- HR home (`apps/web/src/home/HomeHr.tsx` and children): a greeting header
  with the signed-in person's `Avatar` (40) and today's date from the demo
  clock; the pay hero as one large `Card` (figure 933,730.94 with the
  primary button beside it); the net trend as `Area` in a card beside it;
  the four facts as `StatTile`s (people 31, held pay 25,300.00, documents
  9, requests 5) each with an `IconChip`; the pay-run spine and a
  `ProgressBar` (29 ready, 2 need bank details) in a card; the three
  columns (Fix, Waiting for a decision, Today's digest) as cards whose rows
  carry an `Avatar` (32) and a `StatusChip`; a headcount-by-department
  `Donut`; expiries. Grid: 12 columns, 24 px gutters, cards 14 px radius.
  NO wording may change (golden text): restyle only.
- Profile (`apps/web/src/people/Profile.tsx`, `#/people/emp-001`): a cover
  band 120 px tall (an original CSS or SVG composition in the accent:
  flat viridian tints with a few thin concentric arcs; no photo, no
  gradient wash), `Avatar` 96 overlapping the band with a presence dot,
  name, grade chip, job title, a "Reports to" card with `Avatar` 40, the
  three figures as `StatTile`s, tabs with the accent underline, and the
  history as a `Timeline` of tinted icon cards.
- Phone home (390x844, employee seat, `apps/web/src/home/EmployeeHome.tsx`
  and `apps/web/src/ui/EverydayTiles.tsx`): everyday jobs as a 3-column
  grid of cards, each an `IconChip` size 44 with a different `hue`
  (attendance viridian, leave ochre, payslip blue, letters clay, documents
  slate, ask sea) and the label under it; a clock-in card (shift line,
  primary button); bottom bar with icons, the active one in the accent.
- Motion: entrances 120 to 400 ms, ease-out, no bounce (`.rise` in
  `kit.module.css`, charts through `ui/chartMotion.ts`); hover lift only
  inside `@media (hover: hover)`; reduced motion respected; every
  `.animate(` goes through `ui/safeAnimate.ts`; view transitions stay off.

## 3. What is DONE
1. Branch created; dependencies installed.
2. BEFORE screenshots (18 files, `docs/design/visual-v2/shots/before-*.jpg`,
   all under 400 KB) taken from the untouched build.
3. `docs/design/visual-v2/shoot.mjs` (the screenshot script).
4. Tokens for all four themes; the three contrast gates extended; the
   palette validator and its test; the replaced token unit tests.
5. `lucide-react` 1.70.0 added (`apps/web/package.json`, `pnpm-lock.yaml`).
6. Kit primitives listed above and the Avatar upgrade.

## 4. What REMAINS (in order; each step names its exact next action)
R1. LEDGER.md: append a new section `## 29. Visual v2 (1 Dec 2026)` with
    the owner's ruling from section 1, the accent chosen and why, and the
    new gates. Append only; never edit older sections.
R2. Fix the build (section 5), then run the gates in section 7.
R3. Review and finish `Timeline`, `EmptyArt`, the `Empty` `art` prop and
    the tabs upgrade; export `Timeline` and `EmptyArt` from `kit/index.ts`;
    make their three test files pass.
R4. Build the chart kit in `apps/web/src/ui/charts/` to the API in
    section 6, with `tests/unit/charts-kit.test.tsx` and
    `charts-scale.test.ts`.
R5. Add a unit test `tests/unit/kit-core.test.tsx` for Card, IconChip,
    StatusChip, StatTile, SectionHeader, ProgressBar, Avatar and
    AvatarStack (roles, names, the presence label, masked money through
    `<Money/>`, `+N` overflow).
R6. Restyle the shell: `apps/web/src/shell/Rail.tsx` + `Rail.module.css`,
    `TopBar.tsx` + `TopBar.module.css`, the phone bottom bar (search for
    `PhoneTabs`). Keep the roving-tab keyboard code in Rail untouched.
R7. Restyle the three showcase screens as in section 2. No wording
    changes. If a visible text line must change, STOP and list the lines
    for the controller; never edit `e2e/golden/*.txt`.
R8. AFTER screenshots: `node docs/design/visual-v2/shoot.mjs after
    --base=http://localhost:4611`. Look at every one; iterate.
R9. Measure the build (`cd apps/web && pnpm build`) and report the delta
    against the baseline in section 2.
R10. Write `docs/design/visual-v2/README.md`: tokens, kit API with one
    example each, do and do-not rules, and the roll-out guide (which
    component replaces which old pattern, step by step, with a checklist).
R11. Gates (section 7), then commit, push, and report to the controller.

## 5. Why this commit is red, and the fix
a. `pnpm lines` fails on 8 lines in `apps/web/src/ui/kit/` (Card.tsx 19-20,
   IconChip.tsx 15, ProgressBar.tsx 19, SectionHeader.tsx 11, StatTile.tsx
   45-46, StatusChip.tsx 23). Cause: a script appended `| undefined` to the
   optional props. Fix: put each prop on its own line. Keep the
   `| undefined` (the project uses `exactOptionalPropertyTypes`).
b. `npx tsc --noEmit` fails in `apps/web/src/ui/templates/Empty.tsx` line
   37: it passes `className: string | undefined` to `EmptyArt`, whose prop
   is `className?: string`. Fix: declare `className?: string | undefined`
   in `kit/EmptyArt.tsx`.
c. Unknown further errors may appear once (b) is fixed, because the helper
   agents were stopped mid-edit. Fix them file by file.
d. `apps/web/src/ui/kit/StatTile.tsx` passes `className={s.statIcon}`;
   CSS-module class lookups are typed `string | undefined` in this project,
   which is why every kit `className` prop must accept `undefined`.

## 6. API still to build

```ts
// apps/web/src/ui/charts
type ChartColor = 1 | 2 | 3 | 4 | 5 | 6;  // --color-chart-N, fixed order
interface Datum { id: string; label: string; value: number;
  color?: ChartColor }
<Donut label data={Datum[]} format={(n) => string}
  centre={{ value: ReactNode, label: string }} size={160} thickness={18}
  masked legend="side" | "below" | "none" />
<Area label x={string[]} series={[{ id, label, points: number[],
  color?, dashedFrom?: number }]} format height={180} masked yTicks={3}
  endLabel />
<Bars label data={Datum[]} format height={160} highlight={number} masked
  horizontal />
<Spark points={number[]} tone="accent" | "neutral" | "positive" |
  "critical" area masked />
<ProgressRing value max label size={64} thickness={6} tone masked>
  {children}</ProgressRing>
<Legend items={[{ id, label, color, value? }]} layout="row" | "column" />

// apps/web/src/ui/kit
interface TimelineItem { id: string; date: string; title: ReactNode;
  body?: ReactNode; meta?: ReactNode; icon: LucideIcon; tone?: KitTone;
  href?: string }
<Timeline label items={TimelineItem[]} dense />
type EmptyArtName = "inbox" | "calendar" | "people" | "documents" |
  "chart" | "search" | "done";
<EmptyArt name />            // and <Empty art="inbox" ... />
```
Chart rules: original inline SVG, no library; colours by `data-color`
mapped to tokens in `charts.module.css`; 2 px lines, bars with 4 px rounded
ends, 2 px surface gap between donut segments, hairline horizontal grid;
text in text tokens, never the series colour; one tab stop per chart with
arrow-key roving and a tooltip (`ChartTip`); a visually-hidden table of the
values; a legend for two or more series; entrance through
`ui/chartMotion.ts` (`useChartMotion(ref, dataKey)`, marks carry
`data-mark` `data-key` `data-grow`, lines `data-line` with `pathLength=1`,
labels `data-label`); RTL mirrors the time axis. `masked` (set by the
caller from `amountsHidden(state)` in `ui/mask.ts` for money charts only):
draw a neutral shape that leaks no ratio (equal donut segments, a flat
line, equal bars, track only) and put no digit anywhere in the DOM (no
tooltip value, no `<title>`, no figure in an aria-label or the hidden
table; use `MONEY_MASK` from `ui/mask.ts`). The existing
`home/NetTrend.tsx` does the same (it flattens its points when hidden).

## 7. Commands
```sh
cd /home/user/HR-Payroll && pnpm install --frozen-lockfile
cd apps/web && pnpm build                      # about 5 s
npx vite preview --port 4611 --strictPort &    # serve THIS build
cd ../.. && node docs/design/visual-v2/shoot.mjs after \
  --base=http://localhost:4611                 # add --only=profile to filter
# gates
pnpm lines && pnpm -r typecheck
cd apps/web && npx vitest run tests/unit
node scripts/csp-check.mjs --port 4712         # a free port
node ../../scripts/palette-check.mjs
node ../../scripts/contrast-themes.mjs
npx tsx scripts/contrast.ts | tail -1
# e2e shards (own port, one at a time): golden, leak-bank-hidden,
# nodead-home, core. See apps/web/scripts/e2e-shard.mjs for the flags.
```
The shoot script signs in by setting `localStorage` (`signedIn` = role,
`opening` = "seen", `prefs` = `{lang, theme}`); roles used: `hr` and
`employee`.

## 8. Pitfalls met
- `ss` is not installed in this container: check a port with
  `curl -sI localhost:PORT` or `pgrep -af vite` before serving. A stale
  preview makes shots and e2e test the wrong build (handover 7a).
- Vitest runs in jsdom: `import.meta.url` is not a file URL there, so a
  unit test cannot import `scripts/*.mjs` that call `fileURLToPath`. The
  token test runs `palette-check.mjs` as a child process instead.
- `scripts/contrast-themes.mjs` `themeColours()` returns names WITHOUT the
  `--color-` prefix; `apps/web/scripts/contrast.ts` `readThemes()` keeps
  the prefix.
- Three separate contrast gates read the tokens (`scripts/
  contrast-check.mjs`, `scripts/contrast-themes.mjs`, `apps/web/scripts/
  contrast.ts`), and two of them only read literal hex values: keep every
  `--color-*` used in a pair as a literal hex in each theme block.
- `tests/unit/style-rules.test.ts` forbids any colour literal (hex, rgb,
  hsl) in `.css` and `.tsx` outside `theme/tokens.css`, and any physical
  direction (`left`, `right`, `margin-left`, `text-align: left`). Use
  tokens and logical properties.
- A unit test forbids `.animate(` outside `ui/safeAnimate.ts`.
- `exactOptionalPropertyTypes` is on: optional props that receive a
  possibly-undefined value need `?: T | undefined`.
- The existing chart rule (`ui/templates/ChartKit.tsx` `HiddenChart`) does
  not draw a chart at all when amounts are hidden; the brief asks for
  "shape without values". The kit follows the brief with a neutral shape;
  keep `HiddenChart` where it is already used.
- The third-party design skills (`scripts/install-design-skills.sh`) were
  not installed: they clone other GitHub repositories, which this session's
  access does not cover. The built-in frontend-design and dataviz guidance
  was used instead.
- Do not commit `node_modules`, `e2e-progress` or `test-results`; run
  `git status` before each commit. The proof screenshots under
  `docs/design/visual-v2/shots/` are the one allowed exception.
