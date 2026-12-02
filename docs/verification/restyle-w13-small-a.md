STATUS: DONE

# Restyle w13-small-a: payhist, otherpay, selpay (Visual v2)

Branch: claude/restyle-w13-small-a
Base commit: a8cfc09f (head of claude/restyle-w13 and claude/join-final at start)
Commits (one per folder, in order):
- 24436237 w13 payhist: restyle to Visual v2
- 431954f5 w13 otherpay: restyle to Visual v2
- 28ccd2f3 w13 selpay: restyle to Visual v2
- report and screenshots: see `git log` (the commit after 28ccd2f3)
Not pushed. No pull request.

claude/join-final is still a8cfc09f, which is an ancestor of this
branch, so no merge was needed.

## Screens

| Screen (page address) | File | Kit template / components | Done |
|---|---|---|---|
| `#/payhist` | payhist/View.tsx, Import.tsx (ImportPage, Files, Result) | PageHead (ui/templates); Card (informational, container, tinted), SectionHeader, StatusChip, Avatar | yes |
| `#/payhist/person/<id>` | payhist/Person.tsx, Import.tsx (HistoryTable) | PageHead; Card (informational, container), Money through Amt | yes |
| `#/payhist/banks` | payhist/Banks.tsx (BanksPage) | PageHead; Card (informational, container pad none), StatusChip per check, Avatar 24 beside names | yes |
| `#/payhist/banks/<id>` | payhist/Banks.tsx (BankRecordPage, Edit) | PageHead; Card (informational for the record and history, container for the form), StatusChip | yes |
| `#/otherpay` | otherpay/OtherView.tsx (List, Elsewhere, EarlierList, RunLine) | Page (bits, wraps PageHead); Card (informational, container pad none), SectionHeader, Status and NotPayroll as StatusChip, Empty (existing) | yes |
| `#/otherpay/<id>` | otherpay/OtherPage.tsx | Page; Card (informational for the record, container for the chain and the forms), SectionHeader, StatusChip | yes |
| `#/otherpay/new`, `#/otherpay/<id>/edit` | otherpay/OtherForm.tsx | Page; Card (informational for the notice, container for the form) | yes |
| `#/selpay` | selpay/Page.tsx (SelectivePayments, Body, AddForm, Carried) | PageHead; Card (container), StatTile flat x4 with icons, SectionHeader (levels 2 and 3), Avatar 32, StatusChip per row, Empty (existing) | yes |
| selpay RunNote, SlipNote (on pay run and payslip) | selpay/RunNote.tsx, SlipNote.tsx | unchanged markup; their `note` class kept in the sheet | n/a (not screens) |

Notes on the kit use:
- Header: the kit has no PageHead equivalent in ui/kit, so every screen keeps the shared PageHead from ui/templates (the audit listed it as an old template). Gap, see below.
- Stat tiles: the payhist and otherpay screens show no headline figures with labels, so no StatTile there. selpay uses flat StatTiles for its four figures.
- Empty states: payhist's empty lines stay plain muted text. The shared Empty adds a "Nothing here" kicker, which would be new visible wording; this is the open question below.
- Money: every amount still goes through Money / Amt, so Hide amounts masks it as before. No money logic changed.

## Strings added

None. No visible wording changed. No text-changes.md entries.

## Tests changed

None. No test was weakened, skipped or deleted, and no allow-list or baseline entry was added. The unit tests for these folders find roles, test ids and text, not class names, so they needed no edits.

## Needed outside my folders (not edited)

1. ui/templates/templates.module.css, `.emptyState`: `box-shadow: var(--elev-1)`. This fails the conformance "flat" check on `#/otherpay` and `#/selpay` (shadow on the shared Empty state). Fix belongs to the templates/kit owner.
2. ui/kit has no PageHead-equivalent header; the screens use the shared PageHead from ui/templates. Kit gap.
3. ui/kit/index.ts does not export EmptyArt (README asks for it). Not needed by my screens.
4. Decision needed: `#/payhist` empty lines ("No salary history has been imported yet.", "No imports"/"No people" muted lines) would use the shared Empty if the "Nothing here" kicker is allowed as text. Left as muted text to keep wording unchanged. This is the only conformance failure on `#/payhist` ("empty"), as before.
5. otherpay/otherpay.module.css is imported by loanask, leaveadv, gratacc, taxreturns and others. I left it unchanged, so those screens keep the old row, form and heading look until their owners move to a kit look. My screens now use otherpay/view.module.css.
6. selpay RunNote and SlipNote are used on the pay run (payrun/ReviewStep.tsx) and the payslip. Their look changed only through the `note` class, which I kept, so no markup change reached the pay run.
7. Dark theme was not checked on screenshots (tokens only, no colour literals).

## Conformance

Measures did not improve on any of my four routes, so `apps/web/tests/unit/ui-conformance.baseline.json` and `docs/verification/ui-conformance.latest.json` were NOT changed.

| Route | Recorded (latest) | Measured now |
|---|---|---|
| `#/payhist` | flat pass, empty fail | same |
| `#/payhist/banks` | all pass | same |
| `#/otherpay` | flat fail (shared Empty shadow), empty pass | same |
| `#/selpay` | flat fail (shared Empty shadow), empty pass | same |

## Checks (real exit codes)

- `pnpm -r typecheck > /tmp/w13-small-a-tc.log 2>&1` : exit 0 (run after each folder and on the final tree)
- `pnpm lines` (after `rm -rf apps/web/e2e-progress`) : exit 0, "line length ok (max 80)"
- `pnpm vitest run tests/unit/payhist.test.ts` : exit 0, 8 tests
- `pnpm vitest run tests/unit/otherpay-rules.test.ts` : exit 0, 14 tests
- `pnpm vitest run tests/unit/selpay.test.ts tests/unit/selpay-render.test.tsx` : exit 0, 26 tests
- `pnpm vitest run` on rtl-css, type-scale, density (CSS scanners) plus the folder tests : exit 0, 108 tests
- e2e, preview served by `node scripts/e2e-shard.mjs serve --rebuild` (port 4173):
  - selective-payments.spec.ts and phone-no-sideways.spec.ts, desktop and phone : exit 0, 52 passed
  - no-dead-clicks.spec.ts self-tests, desktop : exit 0, 3 passed (the full walk was not run)
  - ux-pay-items, pay-chain, bulk-settle, variable-pay, leave-advance, desktop : exit 0, 14 passed, 1 skipped
- ui-conformance on the four routes (`UI_BASE_URL=http://localhost:4173 node scripts/ui-conformance.mjs --hash ...`) : exit 0

Not run: the full no-dead-clicks walks, no-dead-home, no-dead-dashboards and the full e2e shards; no dedicated e2e spec for `#/payhist` or `#/otherpay` exists beyond the specs above.

## Screenshots

Folder: docs/design/visual-v2/restyle/w13/ (JPEG quality 70, each under 100 KB; all viewed)
- w13-payhist-desk-light-en.jpg (1440x900)
- w13-payhist-phone-light-en.jpg (390x844)
- w13-payhist-banks-desk-light-en.jpg (1440x900)
- w13-payhist-banks-phone-light-en.jpg (390x844)
- w13-otherpay-desk-light-en.jpg (1440x900)
- w13-otherpay-phone-light-en.jpg (390x844)
- w13-selpay-desk-light-en.jpg (1440x900)
- w13-selpay-phone-light-en.jpg (390x844)
- w13-ar-otherpay-desk-light-ar.jpg (Arabic, 1440x900)
- w13-ar-selpay-desk-light-ar.jpg (Arabic, 1440x900)

Layout at 390 px: scrollWidth equals clientWidth (390) on every shot. The bank table scrolls inside its own region at phone width.

## Fixes made while checking

- selpay: the sign-off fieldset had a browser frame and the Save button stretched to full width; fixed in the CSS (committed inside 28ccd2f3).
- payhist: the bank table squeezed to unreadable cells on phone; it now has a minimum width inside its scroll region (committed inside 24436237).
