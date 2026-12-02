STATUS: DONE

Dead-click fixer D5. Branch claude/deadfix-d5, base claude/design-joined-c
(ddb57da3). Sections: me, airticket, einvoice, uxpeople. The same page
fails once per company and seat; each page was fixed once.

## Dead boxes

| Page | Box | Type | Why | Opens now |
|---|---|---|---|---|
| #/me/kpis | goal rows that name a person ("Payments sent before the daily cut-off", "Reconciliation breaks cleared in 2 days", "Archive requests answered in a day") | 1 (open the page that holds it) | A goal has no page of its own. The row names a person, so it opens that person's review: the viewer's own appraisal (#/me/appraisal) for their goals, or a report's review in Team reviews (#/me/team-reviews) for a manager. Built with FilterList rowHref, as the growth Goals list does. Department goals name no person and stay plain rows. | own goal: #/me/appraisal; manager's report: #/me/team-reviews |
| #/einvoice | "Invoices checked 16" (list item) | 3 (information) | No list page holds all checked invoices; #/einvoice/checks lists only invoices with something to fix. The tile is already flat (informational), but the walk reads its wrapping li, so the li carries data-static. | nothing (information) |
| #/einvoice | "With nothing to fix 8" (list item) | 3 (information) | Same as above: clean invoices have no list page. | nothing (information) |
| #/uxpeople | "Hidden now" card (section, holds the undo buttons and the empty state) | 2 (holds controls) | The card holds real controls (the care list's Remove buttons) and content. Card `container`: the card is not tested, its contents are. | unchanged; its Remove buttons still act |
| #/airticket/my | "Booked AED 0.00" tile | 3 (information) | The claims queue (#/airticket/claims) opens for manager, HR and GM only, and lists claims waiting for a decision, not this person's booked total. A link would send employees to a refusal. Now a flat (informational) StatTile; the figure is unchanged (Money inside the same Explainable wrapper). | nothing (information) |
| #/airticket/my | "Held by open claims AED 0.00" tile | 3 (information) | Same as Booked. Money and masking are unchanged: the value is still <Money> through the same Explainable wrapper, so Hide amounts masks it as before. | nothing (information) |

Note on the Held by open claims box: the instruction names a "#/me page". The
failure in the run reports is on #/airticket/my (the page address that holds
the Held by open claims tile). The figure, masking and wording are unchanged.

Judgement call for review: the two airticket figures were type 1 candidates for
manager, HR and GM. I chose information for every seat so the box behaves the
same for everyone and no seat is sent to a page it may not open. If the
controller prefers a link for those seats, it is a small follow-up.

## Files changed (one commit per page)

- apps/web/src/home/extra/MyKpis.tsx (draws #/me/kpis; outside src/me, see below)
- apps/web/src/einvoice/Readiness.tsx
- apps/web/src/ux/people/CarePage.tsx
- apps/web/src/airticket/Mine.tsx

Outside my own folder names: src/home/extra/MyKpis.tsx is the only component
that draws #/me/kpis (src/me/Me.tsx imports it), so the fix lives there. Nothing
in apps/web/src/ui, shell, nav, demo, theme or i18n was edited. No spec, list,
test, golden file or allow-list entry was changed. No new strings were added.

## Checks (exit codes, run in the foreground)

- pnpm -r typecheck: exit 0
- pnpm lines: exit 0 ("line length ok (max 80)")
- apps/web unit tests, batch 1 (airticket-state, einvoice-checks, einvoice-export,
  einvoice-readiness, einvoice-words, books-einvoice): exit 0, 6 files, 73 tests
- apps/web unit tests, batch 2 (ux-people, sweep-people, home-board, home-inbox,
  manager-home-decisions, leak-routes, module-boundary, setup-structure):
  exit 0, 8 files, 96 tests
- node scripts/e2e-shard.mjs serve (E2E_PORT=4310): exit 0; stopped with
  `e2e-shard.mjs stop`: exit 0

## Walk: apps/web/e2e/no-dead-clicks.spec.ts (desktop, --workers=1, --trace off)

Each run used E2E_BASE_URL=http://localhost:4310.

| Test group (title part) | Exit | Result | Remaining failures |
|---|---|---|---|
| "pressable is dead \[me\]$" (manager, employee; 4 people each) | 0 | 8 passed | none |
| "pressable is dead \[.*einvoice" (hr, gm; 4 people each) | 0 | 8 passed | none |
| "pressable is dead \[.*uxpeople" (hr, gm; 4 people each) | 1 | 8 failed | all 8 report only #/warnings (not my page); no #/uxpeople entry |
| "pressable is dead \[.*airticket" (hr, gm, accountant group 8 passed; manager and employee 8 failed) | 1 | 8 passed, 8 failed | all 16 failing entries are #/assist/rules (52 lines in total); no #/airticket entry |

The groups that include airticket (absence+airticket+assist, and
absence+airticket+assist+billing+calsync+compoff) still fail, but only on
#/assist/rules, which is outside my sections. The same is true of the
uxpeople group on #/warnings. These need the assist and warnings fixers.

## Not done / for the controller

- #/assist/rules (list items "Not for your role") and #/warnings: failing in
  the airticket and uxpeople walk groups. Not my sections; not touched.
- The manager and employee [me] walks and the einvoice walks were not run
  against the other sections' rows; each run was filtered to the title pattern
  above.
- Team-segment and All-segment rows on #/me/kpis were not walked (the walk
  checks the default segment). Rows of other people open their review only for
  a manager; department goals have no link.
