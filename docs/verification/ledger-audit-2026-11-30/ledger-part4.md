# LEDGER.md lines 3900-5100 (sections 24bh, 24bi, 24bj, 24bg, 24bl, 24bf, 24bu, 24by, 24bz, 24cc, 24bk, 24cb, 24cg, 24bt, 24bx, 24ci, 24cd, 24cj, 24bn, 24cf, 24ck, 24ch)
Checked against /tmp/wt2 on 30 Nov 2026. Evidence = grep/glob hits.

## UNASSIGNED (NOT BUILT or PARTLY, no BUILD-BRIEFS task covers it)
| Sec (line) | Item | Status | Evidence | What to build |
|---|---|---|---|---|
| 24bg (4069) / 24bf (4224) | Approvals-inbox kind per pay-run chain step | NOT BUILT | no hit in packages/api/src/payroll or routes/approvals.ts for chain steps | inbox kind per step (API) and demo data |
| 24bg (4069) | Approval chain per pay group | NOT BUILT | only in docs/specs/2026-11-29-api-pay-computation.md | chain keyed by pay group |
| 24bg (4070), 24bf (4227) | Other payments API (spec 10a): tables, routes, off-cycle run, chain, journals | NOT BUILT | web only: apps/web/src/otherpay; no otherpay in packages/api or contract; docs/verification/2026-11-29-feature-inventory.md 7.14 says "no off-cycle route" | API/contract/migration for Other payments |
| 24bg (4070) | Pay correction after approval (spec 7a, 10a) | PARTLY | web rectification exists (otherpay, payrun/flow); API has none; spec 7a "design, not built" | API correction record linked to Other payments |
| 24bg (3989) | Loan/fine origination journal (nothing debits 1110/1130 when a deduction is created) | NOT BUILT | packages/engine/src/ledger/rules.ts:347 credits 1110 only | debit side posting when loan or charge is booked |
| 24bg (4031) | API exit module (packages/api/src/exits/settlement.ts) still takes whole entered days, not the exact leave share | PARTLY | exits/settlement.ts uses unusedLeaveDays; share exists only in engine and payroll/run-load.ts | move exits to unusedLeaveAtExit |
| 24bg (4033) | Service 6 to 12 months leave (Art 29(1)(b), 2 days a month) derived | NOT BUILT | still "asked for" via SETTLEMENT_INPUT_REQUIRED (api payroll/compute.ts) | derive the rule or keep asked; owner call |
| 24bf (4216) | Finance step seeded from data (employee id and time beside maker/checker) | NOT BUILT | no hit in packages/demo-data or apps/web/src/demo/data | add field to demo data |
| 24bf (4222) | Sample returned-line result list in demo data | NOT BUILT | no hit | add sample list |
| 24bf (4235) | Retire the older "Re-issue in the next file" step in reconciliation | NOT BUILT (open owner call) | apps/web/src/recon/ExceptionPage.tsx:93 still has it | owner decides, then remove |
| 24bf (4240) | "Not a payroll" label on bonus, commission, settlement screens | PARTLY | label in otherpay, bulkexit, loanask, leaveadv, pay/PastRuns; none in apps/web/src/commissions | add label to the remaining screens |
| 24bf (4243) | Item pages for pay-run steps and Other payments | NOT BUILT | no item kind added | add item kinds |
| 24bf (4246) | Other payments: foreign currency, payment file, statement check | NOT BUILT | otherpay stops at 1090 | extend after task 5 currency |
| 24bz (4513) | Arabic letter templates (catalogue letters English) | PARTLY | apps/web/src/pdf/letter.ts takes lang; templates in apps/web/src/setup/structure/data.ts English | Arabic letter text; task 12 covers catalogues only |
| 24cd (4770, 4826) | Server-side rule for the visa-cancellation lock (screen rule only) | NOT BUILT (owner asked "say if wanted") | lock in apps/web/src/people/moves/Checklist.tsx only | API refusal until signed document |
| 24cd (4775) | Settlement document PDF is English only | PARTLY | apps/web/src/exitdocs/pdf.ts; Arabic PDF path exists in apps/web/src/pdf/engine | pass lang to the exitdocs PDF |
| 24bn (4876, 4906) | Expense claim posting reaches the API ledger (claim event not in POSTING_EVENTS) | NOT BUILT | web posts in apps/web/src/ledger; no claim posting in packages/api/src/ledger | API function plus event; spec docs/specs/2026-11-29-expense-map-api-note.md |
| 24bn (4919) | Claims repaid through the file matched to statement lines | NOT BUILT | stated residual | statement step for claims |
| 24bn (4917) | Per-group expense accounts; companies with a copied chart lack the 15 accounts | NOT BUILT | stated residual | per-group map; chart top-up migration |
| 24cf (4964) | Hiring requisition API (`/v1/requisitions`) extras: allowance breakdown, years, nationality, Finance chain | NOT BUILT | packages/api/src/hiring/requisitions.ts exists without extras; task 28(d) is expense wiring only | extend API |
| 24cf (4986) | Payment of a leave advance posts to the books (employee receivable) | NOT BUILT (open owner Q3) | no leaveadv entry in apps/web/src/ledger | posting through the hook |
| 24cf (5012) | Hiring chain with HR alone (one step) | NOT BUILT | hirepol offers two chains only | add one-step preset |
| 24cf (4994) | e2e hiring-req and leave-advance "written, not run" | PARTLY | specs named in ledger; run result not in log | run in shards `people` and `pay` |
| 24bj.6 / 24bt (4962, 4684) | GCC end-of-service gratuity (refusal stays until sourced) | NOT BUILT | packages/engine/src/gratuity.ts UNSOURCED_PARAM; task 29 is pension only | research source, then rule |
| 24bt (4679) | Emiratisation targets after 2026, check dates, contribution formula (MD 279/2022), Nafis amounts | NOT BUILT (source not found) | docs/legal/register.md SP04 "no amounts anywhere" | counsel or client to supply; register rows (item 4) |
| 24ch (5067) | API notice texts and error messages still say "clocked in" | NOT BUILT | packages/api/src/time/flags.ts, wfh/notice-template.ts | reword to Log |
| 24bk (4420) | Days of pay per unjustified day above 1 read by the pay computation | PARTLY (text only; policy-gated by 24cg) | apps/web/src/absence/impact.ts payUnjustifiedAbsence | wire when a client sets policy |

## Items with a task or already built
| Sec (line) | Item | Status | Evidence / covered by |
|---|---|---|---|
| 24bh (3905) | Meeting link per client tool (calls.provider) | BUILT | apps/web/src/absence/calls.ts; apps/web/src/meetings; task 2 |
| 24bh (3909) | AI meeting assistant using Claude via API, per client, extra cost | DEFERRED (owner: "not promised") | rule-based assistant BUILT in apps/web/src/meetings/assistant*; provider interface COVERED-BY 30 |
| 24bi (3925) | Closing order: advisor review, walkthrough, UI upgrade, deploy only when owner says | PARTLY / DEFERRED | docs/verification/2026-11-30-walkthrough-walk-a..d.md; UI COVERED-BY 14, 15; deploy DEFERRED to owner |
| 24bj.1 (3939) | Cut-off day reaches pay | BUILT | hrflags/cutoff.ts, payfx/route.ts reads cutoffDay, packages/api/src/payroll/cutoff.ts, tests payfx-cutoff-review; task 7(7) |
| 24bj.2 (3942) | No payment account: red flag, HR notification, held out | BUILT | apps/web/src/hrflags (noAccountPolicy, RedFlag.tsx) |
| 24bj.3 (3946) | No manual edit of computed pay | BUILT | 24bk point 3; web audit |
| 24bj.4 / 24bl (3950, 4086) | Half day 4h, 3h threshold, standard day, shortfall flag | BUILT (flag only) | absence/classify.ts; pay effect DEFERRED by 24cg (policy) |
| 24bj.5 (3953) | Pay computation reads attendance records | BUILT | packages/api/src/payroll/run-load-inputs.ts, time/pay-inputs-load.ts, apps/web/src/payfx/attendance.ts; task 7(7) |
| 24bj.6 (3959) | Emiratisation and NAFIS built-in rules | BUILT | packages/engine/src/rules/emiratisation-pack.ts, apps/web/src/emirati |
| 24bj.7 (3964) | Expense category to account map | BUILT | engine/rules/expense-map-pack.ts, ledger/ExpenseMapPage.tsx |
| 24bj.8 (3967) | Unjustified absence red flag, policy days | BUILT | absence/, hrflags/ |
| 24bg (3978) | Pay-run journal balances | BUILT | api/ledger/payroll-events.ts |
| 24bg (4040) | Approval chain (API) | BUILT | packages/api/src/payroll/chain.ts, contract routes-pay-chain.ts |
| 24bf (4110) | Chain, Finance step, file life, Other payments (web) | BUILT | apps/web/src/payrun/flow, otherpay |
| 24bf (4249) | Whether Other payment goes in WPS file; Finance seat sees payee name | OPEN (owner decision) | MASTER-FEATURES line 628 |
| 24bu (4302) | Repo stays public until UI done; findings out of pushed files | DEFERRED (owner ruling, process) | n/a |
| 24by (4320.1) | Named accounting connectors | EXCLUDED by 24ci/24cj, later overridden by 24cv | task 10; apps/web/src/connectors exists |
| 24by (4324.2) | Direct bank payment per bank | DEFERRED until bank known; demo channel BUILT | apps/web/src/bankchan; engine payments/demo.ts; task 4(4) |
| 24by (4327.3) | Mobile app | BUILT | apps/mobile; task 13 |
| 24by (4328.4) | Attendance device integration | BUILT (web) / PARTLY (API match endpoint needs migration) | apps/web/src/devices; tasks 8(4), 28(a) |
| 24by (4330.5) | Arabic sweep outside catalogues | COVERED-BY 12 | in progress |
| 24by (4351) | Competitor study repeated before each client meeting | DEFERRED (process) | docs/verification/2026-11-29-feature-gap-table.md |
| 24bz (4333) | Arabic option visible in top bar | BUILT | apps/web/src/shell/TopBar.tsx |
| 24bz (4345) | Direct bank payment | DEFERRED | as 24by.2 |
| 24bz (4514) | Native reader check of Arabic PDF and strings | DEFERRED (people, not code) | task 12 native-review pack |
| 24cc (4358) | Settlement document, termination routes | BUILT | apps/web/src/exitdocs, engine termination.ts |
| 24cc (4363) | Earned wage access | EXCLUDED as headline (opt-in only, not built) | 24cc; MASTER-FEATURES line 632 lists as not a row |
| 24cc (4366) | Warnings from attendance, warning letters | BUILT | apps/web/src/warnings (letter.ts, Suggest.tsx) |
| 24cc (4373) | Overtime windows, tolerance, premiums per client policy | COVERED-BY 20 (LEA-019) | AT HANDOVER in MASTER |
| 24cc (4375) | Hiring requisition templates | BUILT | apps/web/src/hirepol |
| 24cc (4379) | Group insurance, telehealth | EXCLUDED (owner: PRO's job) | 24cc |
| 24cc (4380) | Multi-currency | COVERED-BY 5 | apps/web/src/entities |
| 24cc (4381) | Leave salary in advance | BUILT | apps/web/src/leaveadv |
| 24cb (4568) | Real host-to-host transport | DEFERRED (no bank known) | engine payments refuses NOT_CONNECTED |
| 24cb (4591) | Playwright pass for Demo channel | PARTLY | COVERED-BY 4 (docs/verification/bank-channel-2026-11-30.md) |
| 24bt (4674) | Owner decisions on bank/insurer target, plain vs strict count | OPEN (owner) | n/a |
| 24bx (4687) | Journal export with mapping | BUILT | apps/web/src/gexport |
| 24ci (4738) | No hand-off to Xero/QuickBooks | EXCLUDED, then overridden by 24cv (task 10) | BUILD-BRIEFS task 10 |
| 24cd (4818) | Open decisions 0 to 4 | BUILT in 24cl | MASTER JOI-016, JOI-019 |
| 24cd (4826) | Savings Scheme staff; five-days-or-five-percent penalty | DEFERRED (owner/counsel) | not computed, shown as such |
| 24ck (5028) | Closure/insolvency notice pay stays "Needs HR decision"; re-ask in plain words | OPEN (owner) | n/a |
| 24ck (5030) | Gratuity after Art 44 dismissal | BUILT as "unchanged" in 24cl | LEDGER 24cl |
| 24ck (5019) | Leaver signs in app; notice 40 days; allowance deduction | BUILT | apps/web/src/exitdocs/MyDoc.tsx, SignBox.tsx |
| 24cf (4996) | Nationality on a post; who signs when HR is the asker; leave advance recovery rule | OPEN (owner) | 24cf questions 1, 2, 4 |
| 24bk (4483) | Extra hours counting anywhere | DEFERRED (policy) | 24cg, 24ch flag only; task 7(7) option |
| 24bk (4487) | OKR check-ins vs attendance word | OPEN (owner, trivial) | n/a |
| 24bk (4489) | demo-data/time-client "clock in" words | BUILT in 24ch | 24ch lines 5057-5061 |
| 24ch (5062) | Goldens edited by hand, Playwright not run | PARTLY | task 14/15 gate; docs/verification/golden-regeneration-2026-11-30.md |
