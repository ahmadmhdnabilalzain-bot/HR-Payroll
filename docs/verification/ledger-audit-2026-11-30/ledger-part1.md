# LEDGER.md lines 1 to 1300: promised / open items vs code (repo /tmp/wt2)

Method: read every line 1-1300 (sections 1 to 24h). Grep of apps/*/src and packages/*/src, then coverage check against docs/BUILD-BRIEFS.md (tasks 1-31). MASTER-FEATURES.md was used only as a cross-check by area (it is a 389-row inventory; per-row mapping not repeated here). Most of sections 1-11 are completed build rulings, not open promises; only open/deferred/ruled-out lines are listed. Status key: BUILT, PARTLY, NOT BUILT, EXCLUDED, DEFERRED. "demo" = built on in-memory demo state only (ledger 24c "demo scene"), which this audit counts as BUILT unless the item itself asks for an API.

## UNASSIGNED (NOT BUILT or PARTLY, no brief covers it)

| Sect/line | Item | Status | Evidence | What to build |
|---|---|---|---|---|
| 3 / L79 (Plan 3 r9) | KMS for master key ("KMS and rotation still deferred") | PARTLY | Rotation exists: packages/api/src/crypto/rotate.ts, keyring.ts. No KMS adapter (grep kms in packages/api: none). Task 24 covers rotation only | A KmsPort + env adapter interface, documented as deployment-only |
| 3 / L147 (Plan 7 r) | Virus scan of uploaded files ("no virus scan yet") | NOT BUILT | grep virus/malware/antivirus in apps+packages src: no hit | Scanner port, labelled Demo scanner, quarantine state, test |
| 3 / L114 (Plan 8 r32) | Permit / MOHRE / WPS setup deadlines and labour-card deadlines | NOT BUILT | no code hit; only expiry feed in apps/web/src/labour | Dated deadline tasks from joining date, shown in the expiry feed |
| 3 / L114 | Visa cancellation deadline | PARTLY | visa cancellation document in apps/web/src/exitdocs/model.ts; no due rule (ledger r23 says none by design) | Deadline rule once the owner/counsel gives one |
| 3 / L114 | Cost of hire and hiring-plan cost | PARTLY | hiring budget P20 only (apps/web/src/nav/areas/hiring.ts); no per-hire cost record | Per-hire cost (agency fee, ads, time) feeding the hiring budget |
| 3 / L114 | Candidate data retention (PDPL) | PARTLY | only mentions in apps/web/src/recruiting/CandidatePanel.tsx, Reports.tsx; no retention rule/purge list for candidates | Candidate retention setting + due list (no auto delete, per 24ak) |
| 3 / L114 | Email-in resignations | PARTLY | packages/api/src/inbound (mail intake) exists; no resignation route; resignation flow is 24at (in app) | Route an inbound mail from a known employee into the resignation request, with review |
| 3 / L114 | Notice during leave; probation-once check; part-time workers | NOT BUILT | no hit in engine/api/web src (part-time only in packages/demo-data policy names) | Engine rules + tests (notice counted across leave; one probation per employment; part-time pay/leave basis) |
| 10 / L451 | Open from Plan 5 review: M1 (Law 7 join and leave in same month drops contribution), M5 (no flag when probation makes sick days unpaid), M10 (two daily bases), M11 (WPS fixed can be 0, half-pay days not in unpaidLeaveDays) | NOT BUILT (no later fix found in ledger or code; unverified) | packages/engine/src/payroll/days.ts, deductions.ts unchanged in intent | Fix or rule each with a test, or record as accepted |
| 10 / L395 (r21) | ILOE and the WPS 85% test "not computed" | PARTLY | ILOE screens exist (apps/web/src/demo/data/safety.ts, nav/short.ts); engine lists them in packages/engine/src/payroll/not-computed.ts; no 85% test | 85% on-time check as an engine/report line, or keep Not computed |
| 7 / L208-222 | Residual notes: purity test misses aliased globals; nationalsExcluded source id; weaker-status rank rule; not-eligible line lists only 1-year minimum; NO_PACK_FOR_DATE wording; Arabic "," vs "،" | NOT BUILT | packages/engine tests unchanged for these (grep alias in purity test: none) | Small engine hygiene fixes |
| 23d/24 / L1031-1071 | Refresh click script and owner cheatsheet for the new Home order; docs/demo/pending-features.md is stale | NOT BUILT | docs/demo/2026-11-27-click-script.md, 2026-11-27-owner-cheatsheet.md, pending-features.md dated 26-27 Nov | Rewrite from the current Home |
| 24g / L1231-1237 | Item 4 "differences between written policy and recorded practice" | PARTLY | closest: apps/web/src/intel/governance (LawPage, Passport); no page named for it found | Page listing policy-vs-record differences, never a legal conclusion |
| 24g / L1260-1264 | Item 5 residence-validity tracker from declared travel | PARTLY | apps/web/src/labour/areas.ts mentions residence; no declared-travel log found (grep: none) | Declared travel log + days-outside-UAE alert at 90/60/30 |
| 24g / L1257-1258 | Item 3 anonymised renewal pack + RFQ for insurers; item 8 "later" | EXCLUDED | owner ruling 24cw (insurance brokerage out of scope, LEDGER L5665, beyond slice) | none |
| 24h / L1283-1298 | Hiring ROI / revenue-per-head | NOT BUILT | grep revenue-per-head, hiring-roi: none | Dept cost from payroll; revenue by connector only |
| 24h / L1287-1298 | Market salary radar; multi-currency remittance split; office-space/visa-desk optimiser; IP-leak offboarding checklist | NOT BUILT | grep salary radar, remittance, hot-desk, ip-leak: none | Per ruling: lawful published data only / needs licensed partner / declared attendance only / checklist of company systems |

## Everything else (coverage and status)

| Sect/line | Item | Status | Evidence or covered-by | What to build |
|---|---|---|---|---|
| 1 / L30-34 | Social media insights (Instagram, TikTok, Snapchat, X), website insights; LinkedIn excluded | PARTLY | apps/web/src/insights; COVERED-BY 10(4), 31. "Full integration" is demo/CSV only | live platform calls need owner accounts |
| 1 / L34 | LinkedIn excluded | EXCLUDED | owner, L34 | none |
| 1 / L35 | Meetings in app with summary and task list | BUILT | apps/web/src/meetings; task 2 (no video, 24bh) | none |
| 1 / L36 | WFH: screen time + hourly location; no screenshots/keystrokes | PARTLY | apps/web/src/wfhagent, packages/api/src/wfh; COVERED-BY 8(3); screenshots/keystrokes EXCLUDED (L36) | none |
| 1 / L33 | VAT FTA-ready reports, e-invoicing | PARTLY | apps/web/src/taxreturns, einvoice; COVERED-BY 4(1),(2). No authority-acceptance claim by design | none |
| 1 / L32 | Documents generation, letters, uploads, sharing, VAT 5% and corporate tax templates | BUILT | packages/api/src/letters, documents; apps/web/src/taxreturns | none |
| 1 / L24 | Expenses, AP/spend, cards, project billing, tasks, intranet and chat in scope; insurance out | PARTLY | expenses apps/web/src/pay/Expenses.tsx, payables, tasks, messages built; corporate cards: none (L143 no cards); project billing COVERED-BY 8(5); intranet COVERED-BY 19 (COM-012). Insurance EXCLUDED L24, 24cw | cards need a licensed partner (not covered) |
| 1 / L25-27 | Uniqueness ideas: KPIs, hiring, training, guidelines, approvals, audit readiness, email integration, tasks, scheduling, budgeting, business trips and flight tickets | BUILT | apps/web/src: okr, learning, recruiting, workflow, intel, tasks, ops, budgets; flight tickets COVERED-BY 20 (EXP-017); email COVERED-BY 24 (PLT-007) | none |
| 2 / L50 | Handover always updated (HANDOVER.md) | PARTLY | docs/CHECKPOINT-2026-11-30.md exists; HANDOVER.md not re-checked | refresh at release |
| 3 / L62-63 | Plan 13 channels (WhatsApp, email-in, SSO, calendar feeds) | BUILT | packages/api/src/whatsapp, inbound, sso, calendar | none |
| 3 / L126 (Plan 6 r10) | Approval spine deferred: delegation, leave-aware rerouting, risk signals, SLA alerts, WhatsApp approvals; leave and pay runs onto the spine | PARTLY | demo: apps/web/src/intel/governance (RoutingPage, FraudPage, StepUpPage); WhatsApp actions packages/api/src/whatsapp/actions.ts; workflow SLA words apps/web/src/workflow. API spine for leave/pay run not moved (24av/24bg built API pay run). COVERED-BY 9(2) for custom chains | API-side delegation/SLA reroute |
| 3 / L141 (Plan 6 r25) | Expense and approval screens | BUILT | apps/web/src/pay/Expenses.tsx, apps/web/src/asks | none |
| 3 / L135 (r19) | OCR reader behind interface, none chosen | PARTLY | apps/web/src/docread (demo reader on samples); live OCR service needs owner choice (24a, 24c) | owner decision |
| 3 / L143 (r27) | Cards, payments, bank payment files | PARTLY | bank channel Demo: COVERED-BY 4(4); cards not covered | deferred to licensed partner |
| 3 / L147 (Plan 7 r) | Plan 7 web screens, no external share links | BUILT (screens) / EXCLUDED (share links) | letters in apps/web/src/asks, pdf; external links ruled out in the same ruling | none |
| 3 / L114 | Ticket/loan/bond/card balances deducted at exit | DEFERRED | flag-only by ruling (packages/contract/src/exits.ts EXIT_FLAG_ONLY); COVERED-BY 20 (EXP-017 tickets), 7(8) loans | none unless owner asks |
| 3 / L114 | Exit interview forms; job posts + careers page; resume parsing; referral/agency ledger | BUILT | apps/web/src/intel/people/Exit.tsx; apps/web/src/recruiting, resume, desk/agency; COVERED-BY 9 | none |
| 3 / L114 | Job-search day tracking | PARTLY | rule shown in packages/contract/src/exits.ts, setup/rules/words.ts; no per-day tracker | add tracker or keep rule-only |
| 5 / L179 | Resolution 340/2026 primary text unread | DEFERRED | research gap, counsel item (L534) | human download |
| 5 / L182 | Unsourced statutory values (overtime premiums, GPSSA base, caps) | PARTLY | still `unsourced` in packages/engine rule packs; apps/web/src/pension/rules.ts; COVERED-BY 11, 29 (pension only) | owner/counsel sourcing |
| 9 / L324-328 | SCR EDR count padding ("01" vs "1"); first bank test upload to confirm | DEFERRED | packages/wps/src/records.ts count(edrCount) unpadded; needs bank feedback | add layout parameter on first bank rejection |
| 12 / L493-500 | Arabic: native review; enforce arReviewed gate; fix HIGH items | PARTLY | arReviewed in apps/web/src/demo/data; owner later made Arabic a visible option (24bz); COVERED-BY 12 (review pack), native reviewer is human | native review |
| 12 / L534 | WPS Resolution 340 | DEFERRED | counsel | none |
| 14-15 / L553-566 | Render plan with cost and owner yes before any Render change | DEFERRED | owner 24dp "no deployment until owner says so" (L6232, beyond slice); docs/demo/render-plan.md, render.yaml exist | none |
| 15 / L584 | Gate: C-1 idle-in-transaction fix on main | BUILT | packages/api/src/db/pg.ts | none |
| 15 / L586 | Plans 15 and 16 wait for the meeting date | BUILT | meeting held 27 Nov | none |
| 17 / L626-630 | Trademark search, app stores, other TLDs, native check of name | DEFERRED | owner parked "too early" L683 | none |
| 17 / L626 | Domain purchase | DEFERRED | L683 | none |
| 18 / L661-664 | Seeded demo database behind the real API | NOT BUILT | grep seedDemo/seeder in packages/api, scripts: none. Owner later ruled "proper demo" (24as, beyond slice) | check 24as; Neon/Render demo only (24an) |
| 18 / L697-705 | Offline single-file build as fallback | BUILT | apps/web/scripts/build-offline.mjs (`build:offline`) | none |
| 18 / L710 | Share list of features not built (pending-features.md) | BUILT | docs/demo/pending-features.md (stale, see unassigned) | none |
| 19 / L729-737 | Navigation map: rows "hours to add, not built"; dedupe pass; owner decides unbuilt areas | PARTLY | docs/design/2026-11-26-navigation-map.md; many areas built since (nav/areas) | re-score map vs current nav |
| 19 / L765-770 | After HR features, build the wider master list (spend/AP, VAT/e-invoicing, meetings, channels, intranet, assistant) | BUILT | finance (ledger, payables, taxreturns, einvoice), meetings, messages, assist; intranet COVERED-BY 19 | none |
| 19 / L771-774 | UAE only, ignore Saudi/India/GCC | EXCLUDED | owner L771 (note: task 5 shows SAR, INR, PKR, PHP only as pay-currency display; task 29 GCC social security is a later owner direction, LEDGER 24cx) | none |
| 20 / L783-786 | Cinematic opening (branch cine) and 3D decision | DEFERRED | grep ribbon/cinematic shows only toast/TopBar/App; not merged | owner decision |
| 20 / L787-790 | E-signatures at employee onboarding; "Sign document electronically" on every document needing signature | BUILT | apps/web/src/asks (signing chain), setup/signing/Templates.tsx; COVERED-BY 9(5) | none |
| 20 / L800-806 | Promo video (4-5 min) after full walk | DEFERRED | owner 24dh/24dn film strategy; not code | none |
| 21 / L817 | Not built then: WP20 pension, WP21 bonus, WP24 Arabic, WP29 assistant, WP30 commission | BUILT | apps/web/src/pension, commissions, assist; Arabic COVERED-BY 12 | none |
| 21 / L815-819 | Gates: client-style walk, owner iPhone check, rescore | PARTLY | verification docs 2026-11-30-walkthrough-walk-a..d; real iPhone replaced by machine checks (24ct) | none |
| 22 / L849 | 1 Named sign-in, "Demo: switch person", access/role request, chairman read-only view | BUILT | auth1 merged (LEDGER 24); apps/web/src/session, accountant | none |
| 22 / L853 | 2,3 HR priority board; schedules | BUILT | apps/web/src/home/board, shifts, schedule | none |
| 22 / L851-858 | 4 chat+announcements; 5 GM tasks view; 6 Operations area; 7 org chart; 8 KPIs/grades; 9 all leave types | BUILT | apps/web/src/messages, ops, tasks, people, okr, absence | none |
| 22 / L857-866 | 10,11,11b letters chain and templates; 14,15 clickable reports and official PDFs; 16 hiring budget | BUILT | apps/web/src/asks, setup/signing, pdf, reports, hirepol | none |
| 22 / L867-880 | 18-21 item pages with history, routing, no dead-end notice, next step | PARTLY | apps/web/src/item (ItemPage, owners.ts ITEM_OWNERS, History.tsx); "HR is handling" and "Nudge HR" present (pro/words.ts, home/board/words.ts); COVERED-BY 14 (dead-click) and Release Gate B | verify by gates |
| 22 / L884-889 | New gates: dead-click test, fail-open, owner devices, Hide amounts masking incl. PDFs | PARTLY | COVERED-BY Release Gate A/B/C and task 14(4)(5) | run gates |
| 23 / L914-926 | Monday list: item2, dc1, dc2, dc3, auth1, pdf1, bb1-bb6, exp1, saf1 | BUILT | merged per 24 (L1046-1050); item/, home/inbox, pdf/, asks/, shifts/ | none |
| 23 / L934-937 | Known gaps: PNG/PDF export of org chart | BUILT | apps/web/src/ui/chartExport.ts, docs/DocPage.tsx | none |
| 23 / L935 | Home sign-off button without confirmation sheet | PARTLY | grep ConfirmSheet/SignOffSheet: none; Button.tsx aria-disabled exists | confirmation sheet on Home sign-off; COVERED-BY 15 only loosely |
| 23 / L935 | Three native controls in hiring sheets | PARTLY | not re-audited; COVERED-BY 14(1) conformance audit | none |
| 23 / L936 | Competitor menu counts marked [R] to verify | NOT BUILT | research task, not code | verify |
| 23 / L936 | Real Safari never tested | DEFERRED | 24ct: machine verification replaces owner | none |
| 23a / L955-961 | Bell items dead, generic list targets, notice rows plain text, IT dead controls (Check again, Jobs tab, KPI Library tab, Auditor access tab, ERP regions, GL and Teams Test connection), chart tooltips | PARTLY | "Test connection" present only in apps/web/src/setup/erp/Preview.tsx; tooltips found in ui/ and reports/dash; notice route in home/inbox/InboxPages.tsx; COVERED-BY 14(5), 15(1), Gate B (nodead-*) | confirm via nodead shards |
| 23b / L972-983 | dc1 Notice detail page, rewire bell, Later chip, guard test | PARTLY | notice pages in apps/web/src/home/inbox/InboxPages.tsx; "Later chip" grep none | guard spec; COVERED-BY 14, Gate B |
| 23b / L972-977 | item2: page body, responsibility table, "HR is handling", "Nudge HR" | BUILT | apps/web/src/item/ItemPage.tsx, owners.ts | none |
| 23b / L981-983 | bb4 open-shift board and Arabic | BUILT | apps/web/src/shifts/OpenShifts.tsx; Arabic COVERED-BY 12 | none |
| 23b / L987-994 | pdf1 not done: anomaly and remedy PDFs, report templates, Ask, auditor view, LetterDoc onto PdfDoc | BUILT / PARTLY | apps/web/src/pdf/checks.ts, ask.ts, letter.ts exist; LetterDoc still referenced separately in asks/ and setup/signing/Templates.tsx (not unified) | map LetterDoc onto PdfDoc (minor) |
| 23b / L995-1000 | dc2 rows: leave detail, calendar, shifts, documents to sign, change my details | PARTLY | COVERED-BY 14 conformance + nodead shards; not re-verified | verify by gates |
| 23b / L1001-1017 | saf1 wave1b fail-open, home1 HR/GM Home clickable | PARTLY | COVERED-BY 15(1) and Gate C | gates |
| 23c / L1022-1027 | Bell Fix link; GM disabled sign-off cue; names caption; trend axis letters | PARTLY | bell to #/pay-run/fix done per 24 (L1061); cue in button.module.css; caption/axis not found | recheck in task 15 |
| 24 / L1062-1065 | Recheck dark theme for disabled sign-off; remove unused downloadReportPdf | BUILT (removed: grep none) / DEFERRED (dark recheck) | task 15(4) themes | none |
| 24 / L1069-1072 | Not built on purpose: pension unconfirmed rate, direct WPS, agent actions, AI resume screening, KPI pay, earned wage access | EXCLUDED/DEFERRED | owner/Claude rulings; pension COVERED-BY 11, 29; EWA reframed as salary advance (24g 10) BUILT apps/web/src/pay/Loans.tsx | none |
| 24a / L1076-1083 | Item page shell, PDFs letterhead, dead-click guard, CSV+Excel beside downloads (own .xlsx writer), PRO share, bank reconciliation, IT requests | BUILT | apps/web/src/item, pdf, gexport, pro (ProPortal, InvoicePortal), recon, it | none (24c: demo scenes, not backed) |
| 24a / L1085-1093 | Fleet (cars, fines, Salik, checklists, report) | BUILT | apps/web/src/fleet | recovery from pay stays a proposal |
| 24a / L1094-1101 | Bookkeeping + finance module better than competitors; research notes | BUILT | apps/web/src/ledger, payables; docs/research/2026-11-29-finance-competitors.md, -2.md, 2026-11-29-uae-vat-finance-rules.md; COVERED-BY 3, 21 | none |
| 24a / L1102-1116 | Document intelligence (read documents into expense, payable, PRO quote, fine, IT cost, visa copy) with confidence, duplicate check, audit hash | PARTLY | apps/web/src/docread (Review.tsx, apply.ts, checks.ts); demo reader on samples only (honest limit); live OCR needs owner choice | live OCR + data-protection check |
| 24b / L1118-1137 | Standing principle: least manual work, each feature states steps removed | PARTLY | principle, not a feature; no per-feature "before/after" doc check | include in brief checks |
| 24c / L1139-1168 | Real-product bar: contract schema, API, migration, RLS, audit, tests, browser verification; all session features only "demo scene" | PARTLY | verification docs per module exist; backing varies. Tasks 27, 28 (backend gaps) cover part | per-module backing audit |
| 24c / L1154-1158 | Needs owner accounts: outbound email, OCR service, live bank feed, accounting connection, Safari/Vivobook, native Arabic review, counsel review, pen test, hosting/key management | DEFERRED | owner/outside | none |
| 24d / L1171-1177 | VAT from primary sources, counsel review before "compliant" wording | PARTLY | docs/research/2026-11-26-vat-einvoicing-primary.md, 2026-11-29-uae-vat-finance-rules.md; COVERED-BY 4(1); wording rule enforced by brief | counsel |
| 24d / L1178-1187 | Own double-entry sub-ledger, hash-chained, period-locked, export to bank GL | BUILT | apps/web/src/ledger, packages/engine/src/ledger, packages/api/src/ledger; export COVERED-BY 10(1) | none |
| 24e / L1197-1205 | Complex shift scheduling and multi-branch payroll (rotations, coverage rules, open shifts and bidding, swaps, auto-schedule, per-branch calendars, branch SIF, cross-branch loans) | PARTLY | apps/web/src/shifts (OpenShifts, RosterTools auto-schedule, Reports coverage); COVERED-BY 8(2) for rotations/patterns; per-branch pay calendar and branch SIF: COVERED-BY 5(1) entities | check bidding, branch SIF |
| 24e / L1206-1211 | Deeper recruiting (requisitions to budget, scorecards, interview scheduling, offers with chain, Emiratisation target on requisition, referrals, time-to-hire) | PARTLY | apps/web/src/recruiting (Pool, ats, analytics.ts time-to-hire, scorecards); COVERED-BY 9(1), 22; "Emiratisation target on the requisition": grep none | add Emiratisation target on requisition |
| 24e / L1212-1216 | OKRs with alignment tree, check-ins, appraisal links, quarterly ritual | BUILT | apps/web/src/okr (Dashboard, KrPage, CheckIns) | none |
| 24f / L1219-1227 | Parallel agents; 90% daily-work kernel map | BUILT | docs/design/2026-11-29-daily-work-map.md | none |
| 24g / L1231 | Item 7 WPS pre-flight | BUILT | packages/wps, apps/web/src/intel/pay/wps; bank-specific formats need bank spec (DEFERRED part); COVERED-BY 4(4) | none |
| 24g / L1232 | Item 14 shift swaps guardrails | BUILT | apps/web/src/shifts | none |
| 24g / L1232-1233 | Item 13 exit/equipment return; licence revocation, courier | PARTLY | exit and clearance built (apps/web/src/resign, bulkexit, it); connector parts need owner accounts | none |
| 24g / L1234 | Item 11 delegation, SLA reroute | BUILT (demo) | apps/web/src/intel/governance/RoutingPage.tsx | API side not backed |
| 24g / L1235 | Item 6 gratuity liability ticker, escrow instruction | BUILT | apps/web/src/intel/pay/liability/Liability.tsx; apps/web/src/gratacc; COVERED-BY 7(1) | bank connector for escrow |
| 24g / L1236 | Item 1 what-if with citations, no court probability | BUILT | apps/web/src/intel/workforce/WhatIf.tsx | none |
| 24g / L1238 | Item 2 Emiratisation (after MOHRE/Nafis rules) | BUILT | apps/web/src/emirati, intel/workforce/Emiratisation.tsx | none |
| 24g / L1246-1248 | Items 9 (tasks and time), 16 (opt-in skills), 18, 19 | BUILT (9, 16) / UNKNOWN (18, 19: numbers not named in slice) | intel/ops/skills.ts, ramp.ts, roll call, creep | map 18,19 to the owner's list in the next slice |
| 24g / L1251-1253 | Item 15 retention-risk indicators with basis | BUILT | apps/web/src/intel/people/Retention.tsx | none |
| 24g / L1253 | Item 17 from internal calendars, grade-band rates | BUILT? | intel/pay/travel/Travel.tsx (per diem) is closest; unverified | verify |
| 24g / L1254 | Item 20 consented follow-up exit survey | BUILT | apps/web/src/intel/people/Survey.tsx, Exit.tsx | none |
| 24g / L1255 | Item 12 concierge in app; WhatsApp adapter later | BUILT (in app) / DEFERRED (WhatsApp adapter needs account) | apps/web/src/desk/concierge | none |
| 24g / L1258-1259 | Item 10 salary advance via chain and deduction caps | BUILT | apps/web/src/pay/Loans.tsx, loanask | none |
| 24g / L1260-1264 | Item 5 as written (log-in location tracking) | EXCLUDED | ruling "Not as written" L1260 | none |
| 24h / L1270-1272 | Org merge sandbox; bus-factor tester | BUILT | apps/web/src/intel/workforce/OrgMerge.tsx; intel/ops/BusFactorPage.tsx | none |
| 24h / L1272-1274 | Dependant visa, school and air-ticket allowances, PRO share 60 days early | BUILT | apps/web/src/intel/pay/dependants/Dependants.tsx; labour | none |
| 24h / L1274-1280 | 1-on-1 copilot; holiday/Ramadan/Friday clash checker; per-diem travel settler | BUILT | intel/ops/OneOnOnePage.tsx, ClashPage.tsx, DateClash.tsx; intel/pay/travel | none |
| 24h / L1280-1286 | Multi-entity intercompany recharge splitter; misclassification shield | BUILT | apps/web/src/entities; intel/ops/contractors.ts; COVERED-BY 5 | counsel on transfer pricing |
| 24h / L1289-1293 | Salary and tenancy verification letter (code exists); open-finance APIs | PARTLY / DEFERRED | verified salary certificate in letters (packages/api/src/letters); open finance needs CBUAE research | none |
| 24h / L1299 | Reading personal email forwards | EXCLUDED | "Not as written" L1299 | none |
| 24g-h / L1265, 1300 | Every idea needs spec, legal check, data-protection note before "done" | PARTLY | docs/research/2026-11-29-uae-intelligence-rules.md exists; per-feature DPIA notes not found | write notes |
| 16-18 | Demo sprint/demo data rulings (one seed, fictional IBANs, no claims) | BUILT | packages/demo-data | none |
| 13 / L530-532 | Headroom and 21st magic-mcp not installed | EXCLUDED | owner decision L531 | none |
