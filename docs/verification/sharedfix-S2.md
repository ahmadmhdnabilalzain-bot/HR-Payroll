STATUS: NOT DONE: fault 3 is fixed (no contrast violation in five runs), but planning-wp25 still fails on desktop in all five runs on a heading-order violation in src/reports/planning/Compensation.tsx (outside my folders). Faults 1 and 2 are DONE.

# Shared-pieces fixer S2 (branch claude/sharedfix-s2)

Base: origin/claude/design-joined-c. Only apps/web/src/ui and
apps/web/src/shell were edited. No spec, helper, unit test, golden,
allow-list or baseline was touched. No sub-agents, no send_message.

## Fault 1: segment chips in a closed popover on phones

| Item | Detail |
| --- | --- |
| Saw | On a phone, the segment chips (for example "Not filed yet") sat only in the closed Filter popover. Before the restyle they were on the page. |
| Changed | apps/web/src/ui/templates/FilterList.tsx: the chip row is rendered on the page, outside the popover. The popover now holds only the extra `filters` slot, and its button shows only when that slot is given. |
| Changed | apps/web/src/ui/templates/templates.module.css (phone block): the toolbar wraps; the chip row takes its own full-width line and scrolls sideways inside its own box (no page scroll). Chips stay 44 px tall. The sheet-only chip rules were removed. |
| Proof: removal-on-chain-anonymises (phone) | PASS |
| Proof: intake-lists-sample-and-takes-in-a-scan (phone) | PASS |
| Proof: security-review (phone, 2 tests) | PASS (2 of 2) |
| Whole file: privacy-removal.spec.ts (phone) | PASS (2 of 2) |
| Whole file: verify-wp27.spec.ts (phone) | 1 passed, 1 failed: letter-code-check-and-withdraw (see note A) |
| Pages looked at after (1440 x 900 and 390 x 844) | /people/verify/intake (phone and desktop), /setup/privacy/register (phone and desktop), /people/verify/expiry (phone), /reports/comp-plan (phone and desktop). The script measured sideways page overflow as 0 px on every page it shot. |

## Fault 2: hidden tab-measuring copy shows a pointer

| Item | Detail |
| --- | --- |
| Saw | The hidden measuring copy of the tab row kept the More tab's `cursor: pointer`. The dead-click check in e2e/pos.spec.ts (`main *` with pointer cursor) found it. |
| Changed | apps/web/src/shell/GroupTabs.module.css: `.measure, .measure *` now have `cursor: default` and `pointer-events: none`. Size is unchanged (cursor and pointer events do not affect layout). |
| Proof: pos "every page reads" (desktop) | PASS |
| Proof: pos "every page reads" (phone) | PASS |
| Whole file: pos.spec.ts (desktop) | PASS (4 of 4) |
| Whole file: pos.spec.ts (phone) | PASS (3 of 3) |
| Pages looked at after | /pos/sales (desktop, phone), /pos/shifts (phone). Overflow 0 px. The tab strip looks unchanged. |

## Fault 3: rolling money figure below 4.5:1

| Item | Detail |
| --- | --- |
| Saw | While a figure rolls or swaps, the roll dims the figure to 0.7 opacity (roll.ts FLOOR). The muted currency and fils ("AED", ".00") then compute to about 3.0 to 4.3:1 in light and dark, below 4.5:1. The text token stays at 6.2:1 or more at 0.7 opacity on every surface in both themes (computed from the token values in src/theme/tokens.css). On base, one desktop run of planning-wp25 reported 3 color-contrast hits. |
| Changed | apps/web/src/ui/Rolling.tsx: FaceView takes a `live` prop, set while a figure rolls or swaps (including the outgoing ghost face). It adds a class to the currency and fils. |
| Changed | apps/web/src/ui/Money.module.css: while live, `.cur` and `.frac` use `--color-text`. They ease their colour as `.settled` does, with no transition under reduced motion. At rest the figure is unchanged. No new colour values. |
| Proof: planning-wp25 (desktop), run 1 to 5 | Exit 1 each time. color-contrast hits: 0 in all five runs. heading-order hit: 1 violation in all five runs (see note B). The spec does not pass, so the five-in-a-row proof is NOT met. |
| Base control (same spec, desktop, once) | Exit 1: color-contrast 3 hits and heading-order. |
| Pages looked at after | /pay-run/revisions (desktop), /pos/sales (phone), /reports/comp-plan (desktop and phone). Resting figures unchanged. |

## Unit tests (apps/web, vitest run on named files)

| Batch | Files | Result |
| --- | --- | --- |
| Fault 1 | payslips-list-render, payslips-list, support-seat-screens, b3-benefits-ui, ui-kit, kit-tabs, desk-table | 7 files, 73 tests, exit 0 |
| Fault 2 | group-tabs-fit, group-tabs, kit-tabs | 3 files, 11 tests, exit 0 |
| Fault 3 | roll, money-scan, demo-money, sec4-money-mask, amount-fields-hidden, pos-money, figures | 8 files, 69 tests, exit 0 |

## Notes

A. verify-wp27 letter-code-check-and-withdraw (phone) fails on the base
   too (checked by reverting my two fault-1 files, rebuilding, and
   running that one test: exit 1). The Verifiable letters rows are
   built by FilterList (src/people/verify/Codes.tsx). The row link now
   wraps only the first cell, so its accessible name no longer holds
   the letter code that the test looks for. This is not one of the three
   faults and I did not change it, because it changes the row link's
   name in a shared list. It needs a decision and is for the owner of
   that fault (or a shared-list fix in a session that owns ui).

B. planning-wp25 heading-order: src/reports/planning/Compensation.tsx:203
   renders SectionHeader level={3} (id cp-pools) straight under the
   page's h1, with no h2 between them. It fails on base and on my build.
   The fix is in that page file, which this session may not edit. The
   fixer for that folder needs to give the section a level-2 heading
   (or add an h2 above it) so that the heading order is h1, h2, h3.

## Real exit codes

| Command | Exit |
| --- | --- |
| pnpm install --frozen-lockfile | 0 |
| pnpm -r typecheck (after fault 1, 2 and 3) | 0, 0, 0 |
| pnpm lines (after fault 1, 2 and 3) | 0, 0, 0 |
| Unit batches (fault 1, 2, 3) | 0, 0, 0 |
| privacy-removal phone, removal-on-chain-anonymises | 0 |
| verify-wp27 phone, intake-lists-sample | 0 |
| security-review phone (whole file) | 0 |
| privacy-removal phone (whole file) | 0 |
| verify-wp27 phone (whole file) | 1 (letter-code-check-and-withdraw, note A) |
| pos desktop, every page reads | 0 |
| pos phone, every page reads | 0 |
| pos desktop (whole file) | 0 |
| pos phone (whole file) | 0 |
| planning-wp25 desktop, runs 1 to 5 | 1, 1, 1, 1, 1 (note B) |
| planning-wp25 desktop, base control | 1 |
| letter-code test on base (control) | 1 |

Port used: 4283 (E2E_PORT). Screenshots were kept outside the repo and
not committed.
