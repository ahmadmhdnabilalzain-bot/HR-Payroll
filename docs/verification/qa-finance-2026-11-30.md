# QA B: finance and procurement (30 Nov 2026)

Head commit before this note: a879261c.
Branch `claude/qa-finance`, from `claude/integration-wave8` (f9c6e97c).
Six sub-areas walked by six agents, each in its own worktree, then merged.
Seats: HR, GM, finance officer, manager, IT. Desktop 1440x900, phone
390x844, tablet 820x1180 and 1024x768, with and without Hide amounts.
Every button, tab and link clicked as HR. Failed-submit value retention
checked on every form that can fail validation.

## Gates (merged head, before the last CSS commit)
- `pnpm lines` ok; `pnpm -r typecheck` clean.
- Full `vitest run tests/unit`: 558 files, 6,731 passed, 1 skipped.
- No crashes, console errors, h-scroll or money-while-hidden on the
  walked routes; IT and manager see walls with no pay.
- Headline figures not touched (net 933,730.94; gross 938,680.94; file
  908,430.94; PR-0001 938,680.94).

## Ties checked (with the purchase-demo branch merged in a scratch copy)
Trial balance balances before (283,415.00) and after sign-off
(1,222,095.94). 1310 32,375.00 = aged receivables. 2010 17,325.00 =
bills booked. 1320 12,120.00 = stock valuation. Assets cost 142,855.00,
NBV 98,949.13 (96,822.67 after the October run). 2020 2,040.00 =
received-not-billed. VAT box 1 50,000.00, VAT 2,500.00 = 2310. Recon
October expected 1,100,558.21 = 908,430.94 + 191,702.27 + 425.00.
Not tied: corporate tax (#/taxreturns/ct) keeps its own fee-income
register (10,287,200.00) beside ledger 4010 (53,000.00). The explain text
now says so; an on-screen note needs the next golden regeneration.

## Findings
| Route | Role | What | Status |
|---|---|---|---|
| #/billing | HR | Seed budgets below hours worked ("329.67 of 160 h") | Fixed 83fbbbbc |
| contracts e2e | HR | Search test assumed no orders | Fixed 83fbbbbc |
| #/exppolicy/setup, breaches | all | No page frame; "1 breaches", "1 limits" | Fixed 54373a09 |
| #/payables | HR | Tile links 30px, figures misaligned | Fixed 954b867e |
| #/entities (all pages) | HR, GM | Title overlapped tabs; 19px gate link | Fixed d80186a7 |
| #/entities/ledger | HR | Recharge memos showed raw ids | Fixed d80186a7 |
| #/budgets/plan | all, phone | 133px sideways scroll | Fixed 308c80ed |
| #/budgets/actual | all | "100% Favourable" on 0.00 actual | Fixed 308c80ed |
| #/pay-run/recon | HR | "1 open exceptions", "1 steps" | Fixed b8ce8ce0 |
| assets, bankchan, payhist/banks | HR, phone | Links under 44px | Fixed b8ce8ce0 |
| #/ledger/journals | HR, GM, phone | 67px sideways scroll | Fixed f1c6f210 |
| #/ledger/matrix, expense-map | HR, GM, tablet | 176px and 217px scroll | Fixed 113fda02 + final commit |
| expense map | HR | Arabic label said "approved" | Fixed e42c5fc9 |
| #/taxreturns/ct | HR | Separate fee-income register unexplained | Explain text 7f6406b4; note on screen not done |
| #/purchase/rfq | HR, GM | Empty | Fixed 936a9c47 (seed, no ledger) |
| #/stock/reservations | HR, GM | Empty | Fixed 12520c70, 9a012bf3 (seed) |
| #/purchase/bills, orders | HR | Wrong card, "Bill matched", "1 lines" | Fixed e1b85460 |
| #/purchase | finance, IT | Dead-end "Not available" | Fixed 9bfe6c21 |
| purchase tablet | HR | 17px back links | Fixed 40bd674c |

Counts: 19 fixed, 2 partial (CT note, golden-locked), the rest below
listed for other areas. Commits: 12 fix commits plus merges.

## Not fixed (golden-locked or another area)
- Banned word "approved/approval" in English labels: "Other approved
  expense" (engine expense-map-defs), "Step-up approval" tab, "Approval
  speed", "Approval routing" (intel nav). Rename with the golden
  regeneration.
- Golden text will fail until regenerated: billing budgets, "Nothing
  posted yet", RFQ and hold rows, "Lines: n", "Bill entered" (no money
  lines changed). Merging build-purchase-demo conflicts in both golden
  files and contracts-ports.test.ts.
- Expense reports count only open claims (1,180 vs 1,605 in the list).
- Shared components: sub-tab pills 32px on desktop and tablet, Home crumb
  35px wide, Explain triggers 19px on touch, timecard search 42px, PO
  links 42px on tablet commitments table.
- Wall pages show lowercase route names as tab titles and no h1.
- Billing draft records (0), and handed-over drafts reach no finance
  screen.
- Finance officer has no purchase grant (nav/seats.ts); PO-0001 stays
  "Sent" though received and billed; seeded hold ids RES-S1 vs RES-5;
  integrity page "Not run yet" over 8 of 8 passed; #/contracts/new
  highlights Overview.
- walk tool needs `signedIn` seeding on wave8 (sign-in gate).

Independent review of the diff: no rule breaks; the ledger table width
point was fixed; dead CSS in entities modules left (harmless).
