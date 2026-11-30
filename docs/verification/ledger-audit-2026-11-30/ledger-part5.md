# LEDGER.md lines 5100-6243 audit (checkout /tmp/wt2, branch wave2)
Note: wave2 has NOT merged tasks 12, 16-31 (branches exist under origin/claude/build-*; apps/web/src/crm, purchase absent; no scripts/remove-module.mjs, packages/mcp, packages/ai). "NOT BUILT here" for those = covered by brief, unmerged.
Briefs: BUILD-BRIEFS tasks 1-31 read. Master: docs/marketing/inventory/MASTER-FEATURES.md read (stale in places: COM-014, PLT-020/021, PER-025 still say OPEN though 24dc ruled).

## UNASSIGNED (NOT BUILT or PARTLY, no brief covers it)
| Section (line) | Item | Status | Evidence | What to build |
|---|---|---|---|---|
| 24bq (5145-5147) | Salary-file clearing steps `salary-file-release` (2110->1090) and `statement-match` (1090->1010/1095) not called by anything: API has no file lifecycle (issue, submit, result) or statement match | PARTLY | engine/ledger/clearing.ts + api/ledger/file-clearing.ts exist; no caller in api/payroll, payments, bankchan, bankfeed, recon (grep) | Wire file issue/result in bankchan and statement match in bankfeed/recon to queue the two postings (task 4 matches result lines but not this clearing; MASTER WPS-012 salary file reconciliation = "none found") |
| 24ce (5171) | Warnings API (web demo only) | NOT BUILT | no packages/api/src/warnings, no warnings schema in packages/contract | contract + routes + store + audit for cases, rules, letters |
| 24ce (5209-5211) | Warnings: deduction, suspension, loss of raise/promotion, dismissal not built | NOT BUILT (deliberate; apps/web/src/warnings/state.ts:13) | - | Only after owner answer on Art 39 deduction limits (5279); otherwise leave |
| 24ce (5263-5266) | Day justification store (24bl) has no store; hours-below-standard no seeded rows; live clock not read | NOT BUILT | apps/web/src/warnings/facts.ts:19 | justification record + feed to warnings/absence |
| 24cl (5368) | Exit settlement company settings (exitPolicy, noticeOverrides) live in demo state only; API `tenant_module_settings` not extended | NOT BUILT | exitPolicy only in apps/web/src/exitdocs, no api hit | persist notice/divisor/deduction switch in API; packages/api/src/exits/settlement.ts exists to extend |
| 24co (5519) | Leave-advance payment should post to the books (backlog) | NOT BUILT | apps/web/src/leaveadv has no posting; no engine/api hit for leave advance | posting rule + journal through hook (accounting) |
| 24da row 23 (5726) | Bank-specific SIF/bank-advice layouts (Al-Ansari, CBD, ADCB, HSBC, Sharjah Islamic .sif/.csv) | PARTLY | task 4 builds only 3 FICTIONAL layouts; grep for ansari/ADCB: no hit; MASTER WPS-011 "once that bank is known" | real per-bank layouts from client bank specs when named |
| 24cu (5594-5607) | 10-15 min training video recorded on final app; launch film 3-4 min; PDFs | PARTLY | media/training-video (script, chapters), media/launch-film, launch-film-v3/PLAN.md, 8 PDFs in docs/marketing; no .mp4 in repo | render finals after UI merge; owner footage/licence for 24dn film (needs owner) |
| 24dg (5879) / sheets | Client sheets "describe the final product" | PARTLY | no "handover" markers in PDFs (pdftotext 0); but Features PDF omits Bradford, Meeting assistant, mail merge, PRO ref | regenerate sheets after merges (docs/marketing/sales-src, features-src) |
| 24dd/24dg (5796, 5896) | Internal salesman guide per claim with demo status | PARTLY | docs/marketing/internal/Salesman-Demo-Guide.md (96 lines) | refresh after wave-3 builds |
| 24cn/24cl open Qs (5489-5502, 5359-5375) | Owner answers on notice basis (calendar days, leave counts as served, benefits in kind, divisor range, cancellation lock as screen rule) | OPEN (defaults settled by advisor 24co 5504) | - | none unless owner overrules; cancellation lock still a screen rule (24cd) = server rule unbuilt |
| 24dj entities (6207) | Setup "Group view" nav line hidden (changes goldens) | OPEN owner call | apps/web/src/entities | owner decides |
| 24bm (5413) | render.yaml / render.live.yaml comments stale | OPEN owner | - | owner |
| Accounting (FIN-006/008/009/024, 6159 n/a) | Financial statements pages (income statement, balance sheet) in web; CASH FLOW statement; comparatives | PARTLY | engine/ledger/report-statements.ts has ProfitAndLoss and BalanceSheet, api ledger/reports/*; no web statements page, no cash-flow function (grep) | COVERED-BY task 21 (unmerged) - listed here because ledger-critical |

## COVERED-BY a task (not built in wave2 or partly)
| Section (line) | Item | Status | Evidence | Covered-by |
|---|---|---|---|---|
| 24cv #1 (5642) / 24cz (5707) | Native iOS/Android apps | DEFERRED (owner: later) | apps/mobile Expo exists (task 13 complete) | task 13 (store submission later) |
| 24cv #2 (5643) | Pay bank directly | PARTLY (Demo channel only) | apps/web/src/bankchan, bankfeed | task 4 built; real bank = per-client |
| 24cv #3 (5644) | ATS depth | BUILT (wave2) | apps/web/src/recruiting, workflow, benchmarks; hiring-workflow-2026-11-30 notes | task 9, 22 |
| 24cv #4,5,6 | LMS, surveys+kudos, 360+nine-box | BUILT | apps/web/src/learning, engage, review360 | task 6 |
| 24cv #7 | Project and timesheet billing | BUILT (draft handoff only) | apps/web/src/billing | task 8 |
| 24cv #8 (5649), 24cw | Insurance brokerage | EXCLUDED | ruling 24cw | - |
| 24cv #9 | Named connectors | BUILT (mappers only) | apps/web/src/connectors | task 10 |
| 24cv #10 | Biometric devices | BUILT (adapters fictional; API match writes no attendance row 5953) | apps/web/src/devices, api time/device-punches.ts | task 8; backend gap = task 28a |
| 24cv #11,12,22 | Multi-entity, multi-currency, cross-entity chat | BUILT behind Group view | apps/web/src/entities | task 5 |
| 24cv #13,14 / 24cx | GPSSA, DEWS | BUILT (settings off) | apps/web/src/pension, settle-difc; engine difc-dews.ts, rules/dews-pack.ts | task 11 |
| 24cv #15,16 | Duty resumption, early-leaving penalty | BUILT | apps/web/src/resume, attpay | task 7 |
| 24cv #17 | Pay benchmarks | BUILT | apps/web/src/benchmarks | task 9 |
| 24cv #18 | Workflow builder | PARTLY (expense type only 6025) | apps/web/src/workflow | task 9; rest = task 28d (unmerged) |
| 24cv #19 / 24dc AI assistant | AI assistants, MCP server | PARTLY | apps/web/src/assist is rule-based; no packages/mcp, packages/ai | task 30 (unmerged) |
| 24cv #20,21 | Receipt scanning, scheduled reports | BUILT (rule-based, in-app inbox) | apps/web/src/assist, docread, reports | task 6 |
| 24cy (5693) | Auto sign-out 10 min | BUILT | apps/web/src/session/defaults.ts idleMinutes: 10; gate note 6045 | - |
| 24cy (5695) / PLT-018 | Phone device matrix | DEFERRED (owner: later) | apps/web/e2e/devices.spec.ts remains | - |
| 24cy (5697) / 24dn (6186) | Error monitoring backend + uptime | PARTLY | packages/monitor, apps/web/src/monitor, api/monitor/{health,store,uptime-log}.ts | task 10 / 28c |
| 24cy (5699) | Every partly wired item completed (attendance->pay, cut-off day) | PARTLY | apps/web/src/attpay, payfx/attendance.ts; MASTER says cut-off "not re-routed" | task 7, 25, 28 |
| 24cy (5704) / 24dc (5773) | Privacy removal per-client policy | PARTLY | web apps/web/src/setup/privacy; no API route | task 10 built web; API = task 28c |
| 24da #24,25 | Gratuity accrual posting + liability report | BUILT (posting default OFF 5937) | apps/web/src/gratacc, intel/pay/liability | task 7 |
| 24da #26,27 | Bulk final settlement, resettlement run | BUILT | apps/web/src/bulkexit | task 7 |
| 24da #28,31,37 | Recurring/unit earnings, pro-rated contributions, salary history, SWIFT | BUILT | apps/web/src/otherpay, payhist; engine payroll/contrib-proration.ts | task 7 |
| 24da #29 | WhatsApp payslip bot | PARTLY | apps/web/src/messaging-channel, api/channels, api/whatsapp (Demo channel) | task 10; API routes task 28c |
| 24da #30 | Loan self-request | BUILT | apps/web/src/loanask | task 7 |
| 24da #32,33 | Comp-off + Bradford; shift rotation | BUILT | apps/web/src/compoff, shifts | task 8 |
| 24da #34 / 24db | US benefits plans | EXCLUDED (24da 5737, 24db 5757) | - | - |
| 24da #35 | Accountant workspace | BUILT | apps/web/src/accountant | task 9 |
| 24da #36 | Mail merge + templates | BUILT | apps/web/src/mailmerge | task 9 |
| 24da #38 / 24db | Books breadth: bank feeds, VAT/CT, e-invoicing, sales invoicing, inventory, assets, budgeting | BUILT (Demo feed; no filing claims) | apps/web/src/{bankfeed,taxreturns,einvoice,sales,stock,assets,budgets} | tasks 3, 4; inventory depth task 26 (unmerged) |
| 24da #39 | Temp-worker staffing | NOT BUILT | grep tempWork/contingent: no hit | task 19 (ATT-026) (unmerged) |
| 24da #40 / 24db (5759) | SOC/ISO certification | DEFERRED (owner applies later) | - | PLT-019 |
| 24da #41 / 24dc (5777) / 24dd (5790) | Giving campaigns | DEFERRED (on request only) | no code | - |
| 24dc (5767) | AI meeting assistant | PARTLY (rule-based) | apps/web/src/meetings rules.ts | task 2; real model path = task 30 |
| 24dc (5769) / 24de (5832) | Social media + website insights | PARTLY | apps/web/src/insights (22 files) | task 10 built; deeper = task 31 |
| 24dc (5770) | Wellbeing challenges | EXCLUDED | ruling 24dc | - |
| 24dd (5801) | Meeting scheduler | BUILT | apps/web/src/meetings | task 2 |
| 24dd (5801) | WFH desktop agent | PARTLY (Demo agent; no installable agent) | apps/web/src/wfhagent, packages/time-client desktop-agent.ts | task 8 |
| 24dd (5806) | In-app video calls | EXCLUDED | ruling 24bh/24dd | - |
| 24df/24dh2 (5836, 5955) | PRO transaction A to Z | BUILT | apps/web/src/pro, docs/verification/pro-transaction-2026-11-30.md; known gaps listed in brief task 1 | task 1 |
| 24dh (5902) / 24dn (6131) | 90 s master film, 3:15 full tour, storyline film with footage | PARTLY | only strategy v2 .md + media/launch-film(-v3) sources | owner supplies footage licence; Fable render |
| 24di (5915) | Blender/AE 3D pipeline | PARTLY (tooling) | media/ sources; no AE handoff package | media session |
| 24cq/24cr (5530, 5551) | UI hybrid, motion | PARTLY | apps/web/src/home, theme, ui; ui-conformance scripts | tasks 14, 15; Arabic for Intel + 360/768 walk (6173) task 12/14 |
| 24dk commercial (6052) | CRM+sales, purchase, modularity | NOT BUILT here | apps/web/src/crm, purchase absent | tasks 16, 17, 18; removal kit scripts/remove-module.mjs absent (24dm 6123) |
| 24dl (6092-6107) | people-core, leave-policy, finance-core, talent-extras, report builder, security-platform | report builder BUILT (apps/web/src/reports, 6223); rest NOT BUILT here | no suspension, succession, background-check hits | tasks 19-22, 24 (23 built) |
| 24dl (6098) | PAY-031/032/033/038/049 | NOT BUILT (MASTER PAY-032 "none found") | - | task 25 |
| 24dl (6101) | UAE-015 GCC social security | NOT BUILT | engine gpssa.ts only | task 29 |
| 24dm (6124-6126) | packages/tenant stripping | DEFERRED (separate later job) | packages/tenant present | - |
| 24dn (6173) | Arabic for Intel strings; native Arabic review (6025, 5267, 6211) | NOT BUILT / external | docs/arabic/untranslated-screens.md | task 12 (unmerged); native review = owner |
| 24dn people extras (6220) | e2e shard list: session-reminder in two shards, waiting-count in none | OPEN | - | release gate controller |
| 24dp (6232) | No deployment until owner says; one final deploy; full release gate on final tree | PENDING owner | live site on 7744898 | gate sessions in BUILD-BRIEFS |
| 24ct (5581) | Phone verification by machine | DEFERRED by 24cy | - | - |
| 24cs (5564) | Render deploy by connector | PENDING owner go (24dp) | - | - |

## Accounting ledger summary (chart, journals, close, statements)
- BUILT: chart + trial balance + journals + periods + manual journals (apps/web/src/ledger Chart/Trial/Journals/Periods/NewJournal; api ledger chart.ts, manual.ts, periods.ts, period-close.ts, month-end*.ts, integrity.ts, schedules.ts, reports/*), pay-run posting, supplier journals (24bq), close gate, entity ambiguity guard, sales/stock/assets postings (24dk).
- PARTLY/UNASSIGNED: file clearing wiring (2110->1090->1010); leave-advance posting; income/balance statements web pages + cash flow; per-bank real file layouts.
- COVERED-BY task 21 (unmerged): statements, integrity check UI, month-end close checklist/reopen, recurring journals, comparatives, e-invoice import, payables FX/credit notes.

## Counts (rows above, approximate)
UNASSIGNED 13 (NOT BUILT 6, PARTLY 5, owner-open 4 incl. overlap); BUILT 22; PARTLY (covered) 16; NOT BUILT here but covered 8; EXCLUDED 5; DEFERRED 6; pending owner 2.
