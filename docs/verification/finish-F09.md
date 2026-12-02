STATUS: NOT DONE: two visual faults sit in shared templates (ui/templates), which this brief does not let me edit: the Empty box inside a card, and phone money rows that run past the card edge on Budgets actual

# Finish F09 report (base origin/claude/design-joined-c at 701e6ee6)

Measure: `modaudit.py` (from claude/controller-briefs). Before: all 11
folders MIXED (one CSS file each held private card styling). After: all
11 NEW.

| Folder | Class before | Class after | Pages looked at (1440 / 390) | Still old, and why |
|---|---|---|---|---|
| accountant | MIXED | NEW | #/accountant / same | Comment bubbles are now kit Card (flat, or tinted for finance). Tab selected state is accent-soft, not a raised surface. |
| acct-split | MIXED | NEW | #/acct-split, #/acct-split-me (1440); #/acct-split (390) | Requests empty state is the shared Empty template, which draws its own bordered box inside the card (box in box). Not in my folders. |
| airticket | MIXED | NEW | #/airticket/register, #/airticket/setup (1440); #/airticket/register (390) | Nothing private left. |
| assets | MIXED | NEW | #/assets/register, #/assets/run (1440 and 390) | Tabs box and fields restyled; flatEmpty no-op shadow rule deleted. |
| bankchan | MIXED | NEW | #/bankchan (1440, 390); #/bankchan/status off state (1440, 390) | Refusal texts untouched. The on-state of bank-status was not reached (switch set-up did not turn it on). |
| benchmarks | MIXED | NEW | #/benchmarks (1440, 390) | Nothing private left. |
| benefits | MIXED | NEW | #/benefits/report (1440, 390) | #/benefits/catalogue not viewed. |
| budgets | MIXED | NEW | #/budgets/plan, #/budgets/actual, #/budgets/approval (1440); actual and approval (390) | Phone #/budgets/actual: "Actual to date AED 0.00" runs past the right edge of the row card. Comes from the shared ReportPage phone layout (ui/templates), not from my CSS. Not fixed. |
| bulkexit | MIXED | NEW | #/bulkexit (1440, 390) | #/bulkexit/resettle not viewed. |
| candidateportal | MIXED | NEW | #/candidate/<id> off state only (1440, 390) | On-state not reached: the candidate switch set-up did not open the portal. Needs a look before sign-off. |
| candtags | MIXED | NEW | #/people/recruiting/tags (1440, 390) | Nothing private left. |

Changes made
- Field backgrounds (input, select, textarea, pick, cell) moved from the card surface to transparent, so they sit on whatever holds them. The shared field template is not touched.
- Hairlines that used the card edge token now use --color-divider (row separators, fieldset boxes, comment bubbles).
- accountant: the selected tab no longer uses a raised surface (accent-soft and accent-text tokens). Comment bubbles in Thread.tsx are now kit Card (variant flat, or tinted accent for the finance side), marked informational (no controls inside).
- assets: deleted the `.flatEmpty > div { box-shadow: none }` rule (nothing left to reset). Deleted its comment too.
- No strings, logic, guards, audit lines or test expectations changed. No test edited.
- Refusals (bank channel) untouched.

Checks (exit codes, foreground)
- `pnpm -r typecheck`: exit 0
- `rm -rf apps/web/e2e-progress; pnpm lines`: exit 0 (line length ok, max 80)
- Unit tests naming my folders (28 files, three batches, run from apps/web with `npx vitest run`):
  - batch 1 (10 files): exit 0, 165 tests passed
  - batch 2 (10 files): exit 0, 148 tests passed
  - batch 3 (8 files): exit 0, 169 tests passed
- `node scripts/e2e-shard.mjs serve` (E2E_PORT=4190): server started and answered 200; stopped afterwards with `stop`.
- e2e specs: not run (not required by this brief's checks).

Screenshots: taken to the scratchpad only, not committed; not in the repo.

Needed outside my folders (shared, for the controller)
1. ui/templates Empty: when nested inside a Card, its own border and surface make a box in a box.
2. ui/templates ReportPage phone rows: long money strings overflow the row card at 390 px (seen on budgets actual).
