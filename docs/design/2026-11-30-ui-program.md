# UI, visuals, theme and navigation: the program

Date: 2026-11-30. Scope: LEDGER 24z (full theme and shell) and the 15
upgrades in `2026-11-29-uae-visual-benchmark.md` section 8. Owner start
order: 30 Nov, "ui and visuals and theme and navigation".

## Rules that hold for every workstream

- Ink, paper and grey only on screens; state colour with a word beside
  it; no client brand colour (a client's logo and letterhead go on PDFs).
- Type tokens 12/13/15/17/22/28/56. Vite, React, CSS modules. GSAP with
  a `prefers-reduced-motion` path. 80-character lines (`pnpm lines`).
- Hide amounts masks every figure, including charts, print and PDF.
- Headline numbers do not move (net 933,730.94, gross 938,680.94, file
  908,430.94 with 25,300.00 held, leaver 191,702.27, HR waiting 4).
- Fix order: spacing, colour, icons, copy, type, layout, details, visuals,
  motion. Do not restyle before spacing and colour are right.
- Arabic stays a visible top-bar option; every new string has English and
  Arabic; no hard-coded client words; the tenant-words ratchet only falls.
- Side-tab accent borders are removed (known finding at
  `ui/templates/templates.module.css` line 479).
- No "AI look": no purple gradients, glows, identical card triples, emoji
  labels.

## Workstreams (disjoint file ownership)

1. **Theme and tokens** (`src/theme/*`, `ui/Money*`, `ui/mask*`,
   `prefs/*`): four themes on one token set, all ink/paper/grey:
   Paper (light, default), Ink (dark), Sunlit (high-contrast light for
   bright rooms and phones outdoors) and OLED (true black). Contrast
   checked for every pair (WCAG 2.2 AA, with a script). Numeric
   typography as a system: tabular figures, right-aligned decimals, thin
   space after AED, UAE grouping, stable mask width. Density control
   (comfortable and compact) for every table, remembered per person.
2. **Shell and navigation** (`src/shell/*`, `src/nav/*`): the top bar,
   section panels, role menu, palette. Visible Ask field and role quick
   actions (five verbs per role with shortcut hints), theme and language
   controls grouped, breadcrumbs and a consistent page header, phone
   bottom bar with the everyday-jobs grid, keyboard-first focus order.
   Navigation keeps the rule: a short bar, every feature behind it.
3. **Home** (`src/home/*`): shrink Home to one screen of decisions
   (hero, KPI strip with hairline sparklines, top four priorities, "All
   12" opens the rest), hero folding to a 56px bar on scroll, "Today"
   digest instead of a feed, provenance footers, phone everyday tiles.
   Target under about 2,000px at 1440.
4. **Data display** (`src/ui/templates/*`, `reports/dash/*`,
   shared table, chart and empty-state components): one chart grammar,
   layout-true skeletons, designed empty and filtered states, paper
   previews for letters, payslips and reports, sticky headers and row
   actions on hover and focus.
5. **Arabic leak sweep** (after 1 to 4 settle): move strings outside the
   catalogue into it, month names, punctuation side, an e2e check for
   Latin runs on the Arabic Home; then the 297 English-only screens.

## Order

Workstreams 1 to 4 run in parallel in separate worktrees, each committing
often; the main thread merges them in the order 1, 2, 4, 3 and runs the
gates after each merge. Then the walkthrough (screens at 1440, 1024, 768
and 360 wide, light and dark, English and Arabic), a no-dead-clicks and
no-blank-page pass, the advisor's full review, and the Arabic sweep.

## Gates for each workstream

`pnpm lines`, `pnpm typecheck`, `pnpm lines:test`, the related unit tests
(one worker), a screenshot set per changed screen at 1440 and 360 in
light and dark, and a contrast report. A change that moves a headline
number is a defect.

## Scope map: the held-back items (LEDGER 24z) by workstream

| Item | What | Owner |
|---|---|---|
| U32 | Sunlit and OLED themes | 1 Theme |
| U07 | QR on the letter verification page | 4 Data display |
| U17 | Drag to delegate in who-signs | out of this program: a governance feature, back to the build list |
| U18 | Natural-language undo drawer | 2 Shell (a drawer in the shell; reads the existing undo state) |
| U21 | Focus tunnel for the pay run | 2 Shell (a mode of the shell: nav and chrome fold away) |
| U22 | Copy as slide for charts | 4 Data display (one action on the shared chart) |
| U23 | Event modes (payday, audit) | 3 Home (priority order change, not a skin) |
| U24 | Smart empty states, sample import | 4 Data display |
| U27 | Onion profiles (five daily facts first) | 4 Data display (the profile template); 3 only places it |
| U29 | Floating context pill | 2 Shell |
| U33 | Empathetic mode | 3 Home (suppresses celebratory content) |

Benchmark upgrades: 1 and 2 and 3 and 14 and 15 to Home (3); 4 to the
Arabic sweep; 5 and 6 to Shell (2); 7 and 8 to Theme (1); 9 split:
the tile component is built by Shell (2), Home only places it; 10 to 13
to Data display (4).

## Single owner per shared piece

- Everyday tiles, Ask field, quick actions: built and exported by 2;
  3 places them and does not restyle them.
- Density: the attribute, the control and the token effect are 1's; each
  table template in 4 reads the attribute and nothing else.
- KPI sparkline: 4 owns `Sparkline`; 3 imports it.
- Theme provider and its values: 1; the control in the top bar: 2
  places the control 1 exports.
- `templates.module.css` side-tab at line 479: 4.

## Token contract (committed before the builders branch)

- `<html data-theme>` takes `light`, `dark`, `sunlit`, `oled`. Saved
  values `light` and `dark` keep their meaning; "Paper" and "Ink" are only
  the labels shown for them. System preference still picks the default.
- `<html data-density>` takes `comfortable` and `compact`.
- Workstreams 2 to 4 use semantic tokens that exist today. They add no
  raw colours and no new tokens; a missing token is a request to 1.

## Builder brief (every builder)

- Heavy jobs (typecheck, vitest, build, Playwright) run through one
  shared lock: `flock /tmp/claude-0/heavy.lock <command>`. One heavy job
  runs machine-wide.
- Own preview port: 4411 (1), 4412 (2), 4413 (3), 4414 (4). Kill your
  preview and browser when you finish.
- Install with `pnpm install --offline --frozen-lockfile`; never symlink
  `node_modules`.
- Do not touch golden files, leak lists or `LEDGER.md`; the main thread
  regenerates and records them once after the merges.
- Load the `impeccable` skill and read `~/.claude/my-checklists/ux-laws.md`.
- Screenshots go to `/tmp/claude-0/ui/<workstream>/` (1440 and 360, light
  and dark); report the paths. Commit after every slice.
