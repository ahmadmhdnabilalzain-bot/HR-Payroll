STATUS: DONE (with the gaps listed below)

# Restyle report, w04 (intel: page files and folders a to m)

Branch: `claude/restyle-w04`. Base: `origin/claude/join-final` at
`a8cfc09f`, then merged to `e11d7b85` (no conflicts; the merge brought
Block `informational` and `container` props, which the new code uses).

## Scope

- Owned: `apps/web/src/intel/` page files directly in the folder, and
  `governance/` (the only sub-folder whose name starts a to m: `ops`,
  `pay`, `people` and `workforce` belong to the other session).
- The top-level files (`IntelRouter.tsx`, `module.ts`, `module.ui.tsx`,
  `modules.ts`) hold routing and module wiring only and have no markup,
  so there was nothing to restyle in them.

## Screens

| Screen (page address) | File | Kit and shared pieces used | Done |
|---|---|---|---|
| `#/intel` (governance hub) | `governance/GovernanceView.tsx` | `PageHead` (template), `Card` with `href` for each module link; old `hubLink` surface and hover border removed | done |
| `#/intel/fraud` | `governance/FraudPage.tsx` | `Strip` (flat `StatTile`), `Block`, list `Card as="li" variant="flat"`, `StatusChip` for tier and state | done |
| `#/intel/step-up[/<id>]` | `governance/StepUpPage.tsx` | `Strip`, `Block`, list `Card`, `StatusChip`; second-device sheet on a token card (see gaps) | done, with gaps |
| `#/intel/passport[/<site>]` | `governance/PassportPage.tsx` | `Card` (site and worker rows), `StatusChip`; worker rows `container` or `informational` by what they offer | done |
| `#/intel/binder[/<person>]` | `governance/BinderPage.tsx` | `Block`, `Card` (access-log rows `informational`), shared `DownloadPdf` | done |
| `#/intel/latency` | `governance/LatencyPage.tsx` | `Strip`, `Block`; heat table and group buttons on token CSS | done, with gaps |
| `#/intel/routing` | `governance/RoutingPage.tsx` | `Strip`, `Block`, step `Card container`, `StatusChip`; `DelegateBoard` is outside the folder | done, with gaps |
| `#/intel/law[/<draft>]` | `governance/LawPage.tsx` | `Block`, source and draft `Card`, `StatusChip`; empty state is shared `SampleEmpty` | done, with gaps |
| `#/intel/governance-settings` | `governance/SettingsPage.tsx` | `Block`, module `Card informational`, setting `Card container` or `informational` | done, with gaps |
| `ItemFix.tsx` (fix on item page) | `governance/ItemFix.tsx` | none changed (form only) | no change needed |

`governance/bits.tsx` (`Strip` now flat tiles, so they never look or act
like controls) and `governance/gov.module.css` (private card, tag and
outlined-sheet CSS removed; tokens only; no `:hover` left).

## Strings added

None. No visible string was added, removed or changed, so
`text-changes.md` is untouched. Status words keep their text and move
from `StatusPill` to `StatusChip` (icon plus word, never colour alone).

## Logic

Unchanged. Only JSX class names and wrapper elements moved. Route
guards, `gate()`, `canAct()`, the audit lines, the masking helper and
every `li`/`h3 a` structure the e2e specs rely on are kept.

## Tests changed

None. No test was weakened, skipped, deleted or added. No allow-list or
baseline entry was added.

## Conformance rows

Not changed. Measured with `scripts/ui-conformance.mjs --hash` against
the preview of the merged build, and with a fresh-load probe:

- `#/intel/fraud`, `#/intel/governance-settings`, `#/intel/routing`:
  the `empty` check still fails. The matches are data text that starts
  with "No" or "Nobody" (findings, settings notes, and the
  `DelegateBoard` names). The copy must stay, so the rows stay as they
  are.
- `#/intel/step-up`, `#/intel/law`: the `flat` check fails on the shared
  empty-state box (`ui/templates/templates.module.css`, `.emptyState`,
  `box-shadow: var(--elev-1)`). The latest committed audit recorded
  `flat: true` for both. This branch does not change the empty-state
  path, and I did not verify why the two results differ.
- No measure improved, so no row was edited and the baseline only
  shrinks where the audit says so: nothing to remove.

## Needed outside the folders (not done here)

1. `ui/templates` `.emptyState` has a shadow: the `flat` rule fails on
   every shared empty state (step-up, law). Owner: the templates or
   kit session.
2. The kit has no table, form-field, sheet or dialog, and no tabs. The
   governance heat table, the form inputs, the second-device sheet and
   the latency group buttons keep token CSS and the shared button
   classes. The kit needs these pieces, or they need a decision that
   they stay local.
3. `ux/people/DelegateBoard.tsx` (used by `#/intel/routing`) has its own
   look and a "Nobody holds ..." line that trips the `empty` probe.
   Owner: the people session.
4. The `empty` probe reads any text that begins "No " or "Nobody" as an
   empty state. Data rows that start that way (fraud findings, settings
   notes) fail it. The probe rule needs an owner decision.

## Checks (exit codes, run in the foreground)

| Check | Exit | Result |
|---|---|---|
| `pnpm install --frozen-lockfile` | 0 | ok |
| `pnpm -r typecheck` (before and after the merge) | 0, 0 | ok |
| `pnpm lines` (before and after the merge) | 0, 0 | line length ok (max 80) |
| `vitest run` on governance-web, style-rules, tokens, type-scale, rtl-css, ui-conformance, kit-informational, kit-container, kit-card-names, intel-nav, leak-routes, arabic-surfaces, kernel-registry | 0 | 13 files, 173 tests passed |
| `e2e/intel-governance.spec.ts` + `intel-governance-seats.spec.ts`, desktop | 0 | 15 passed |
| same, phone | 0 | 12 passed |
| `e2e/phone-no-sideways.spec.ts`, phone | 0 | 24 passed |
| `e2e/no-dead-clicks.spec.ts`, self-tests, desktop | 0 | 3 passed |
| `e2e/no-dead-clicks.spec.ts`, "every link" sweep, `[intel]` chunks, desktop, after the merge | 0 | 12 passed |

Notes on the sweep. An earlier desktop sweep covered every role and
stopped at the background time limit; its `[intel]` chunks passed for
hr, gm and manager. Two chunks outside intel failed for hr and gm
(`dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice`). I did
not check whether they fail on the base commit. Not run: the sweep for
the employee and IT seats, and the full sweep on the phone project.

The preview ran on port 4611 (not 4173), built from this checkout.

## Screenshots

Folder: `docs/design/visual-v2/restyle/w04/`. Desktop at 1440 by 900,
JPEG quality 70, 1x (the 2x shots were over 150 KB). Phone at 390 by
844, 2x. Every file is under 150 KB, and no screen scrolls sideways at
either size.

- `intel-hub-desk.jpg`, `intel-hub-phone.jpg`
- `fraud-desk.jpg`, `fraud-phone.jpg`
- `step-up-desk.jpg`, `step-up-phone.jpg`
- `passport-desk.jpg`, `passport-phone.jpg` (`?sector=sme`, where the
  module is switched on; the bank tenant shows "Not switched on")
- `passport-site-desk.jpg`, `passport-site-phone.jpg`
- `binder-open-desk.jpg`, `binder-open-phone.jpg`
- `binder-dossier-desk.jpg` (after the case is opened and compiled)
- `latency-desk.jpg`, `latency-phone.jpg`
- `routing-desk.jpg`, `routing-phone.jpg`
- `law-desk.jpg`, `law-phone.jpg`
- `governance-settings-desk.jpg`, `governance-settings-phone.jpg`

I looked at these before the final re-shoot (the re-shoot changed no
markup): fraud, step-up, latency, law, routing, governance settings,
binder dossier and hub at desktop size; passport site, and routing at
phone size. Not viewed by eye: binder open form, passport list, and the
other phone shots. I checked the phone shots for sideways scroll only
by the page-width test. What I looked for: no outlined boxes, no
clipped labels, and status words beside their icons.
Gaps still visible: the native selects and inputs in step-up and the
settings form (kit has no form field); the empty-state box carries a
shadow (shared template, see above).

## Not done, or not checked

- Arabic (RTL) and dark theme were not screenshotted for this folder.
  The page code uses logical properties and tokens, and the RTL and
  arabic-surfaces unit tests passed.
- No pull request was opened: the brief for this session says no pull
  request and no deploy.
