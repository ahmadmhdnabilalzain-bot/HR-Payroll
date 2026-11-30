# LEDGER.md lines 1300-2600 audit (repo /tmp/wt2). Read-only. Paths below are under apps/web/src unless noted.
Method: read every line 1300-2600; grep/Glob under apps and packages; cross-read docs/BUILD-BRIEFS.md (tasks 1-31) and MASTER-FEATURES.md (its line 632 lists "not rows": ideas no task covers).
Note: 24dm (outside this slice, quoted in BUILD-BRIEFS) makes the repo a master with no packs/module switches; this softens 24m/24q "per-tenant switch" items. 24dp: no deployment until owner says.

## UNASSIGNED (NOT BUILT or PARTLY, no brief covers it)
| Sec | Item | Status | Evidence | What to build |
|---|---|---|---|---|
| 24i L1325 | Heat-index midday-break evidence (MOHRE midday rule read from primary text; NCMS by connector; evidence of what was scheduled, no compliance claim) | NOT BUILT | grep midday/heat/NCMS: 0 hits in apps; MASTER row 632 lists "heat-index evidence" as not a row | page + rule data from primary source, evidence log; connector port |
| 24i L1326 | Payroll cash-flow forecast (bank balance + receivables by connector; alert only, no financing) | NOT BUILT | only intel/pay/liability (gratuity ticker) exists; row 632 | forecast page from pay calendar + bank feed (bankfeed exists) |
| 24i L1327 | Card auto-freeze (policy engine; freeze via issuer API) | NOT BUILT | grep freeze: 0; row 632 | policy rules + port with Demo issuer |
| 24i L1330 | Calendar focus protection and meeting cost (rates from grade bands) | NOT BUILT | grep: 0; task 2 meetings has no cost/focus; 24q returned it to backlog | optional add-on to meetings module |
| 24j L1361 | Sales quota balancer (proposal with basis) | NOT BUILT | grep quota: only labour work-permit quota; task 16 CRM has forecast but no quota | proposal view in CRM/sales |
| 24j L1349 | Corporate-tax disallowed-expense flags in ledger (fines, entertainment; flags only) | PARTLY | taxreturns/CtPage.tsx + engine tax/corporate-tax.ts exist (task 4); accounts.ts has 6230 "non-deductible" label only; no flag logic. MASTER FIN-017 COMMITTED | flag rules on ledger lines + list in CT workings |
| 24k L1405 | Duplicate-work radar (Notion/Jira) | NOT BUILT | grep: 0 | connector-dependent; design the port only |
| 24k L1404 | Building systems/BMS and door controllers | NOT BUILT | grep: 0 | connector-dependent; port only |
| 24n L1496 | Focus-tunnel mode for pay run and settlements | NOT BUILT | grep focusTunnel: 0 | UI mode |
| 24n L1507 | Natural-language undo history drawer with batch rollback | NOT BUILT (toast undo exists: ui/Toast.tsx) | grep undoHistory: 0 | drawer fed from audit/undo store |
| 24n L1506 | Drag-to-delegate within who-signs authority | NOT BUILT | intel/governance/RoutingPage.tsx and desk/cover have no drag | delegation drag UI |
| 24n L1514 | Floating context pill with suggested actions | NOT BUILT | grep: 0 | shell component |
| 24n L1513 | Onion profiles (five daily facts first) | NOT BUILT | grep: 0 | people profile summary |
| 24n L1518 | Empathetic mode (suppress celebratory content after bereavement/hospital/redundancy) | NOT BUILT | grep: 0 (row 632 lists it) | Home/notice suppression rule |
| 24n L1503 | Leave date picker with team-coverage overlay | PARTLY | timeoff/Requests.tsx shows overlapsWith text; TeamCalendar exists; no overlay in picker (row 632) | coverage overlay in picker |
| 24n L1508 | Live paper preview of the generated letter before sending | PARTLY | mailmerge/Preview.tsx (task 9) previews merge; letters flow has no live preview (row 632) | preview pane in letter request |
| 24n L1511 | Smart empty states with sample import | PARTLY | ui/templates/Empty.tsx is designed empty state; no sample import | add sample-import action |
| 24n L1521-1526 | Phase 2 native/connector: WhatsApp/Teams/Slack cards (PLT-012 is task 24, below), camera-first dock, voice mode, Wallet passes, wearables, widgets, kiosks/NFC, browser extension, AR scanner, QR stickers, room tablets, haptics, multiplayer, ghost-cursor tutorials, offline-first sync | NOT BUILT (owner: later, after real backend) = DEFERRED by owner; apps/mobile exists (task 13) with offline cache and deep links | none | keep deferred; list for phase 2 |
| 24ae L2156 | Item 7 PRO share portal as server version (32-byte hashed token, expiry, revoke, rate limit, audit) | NOT BUILT | no PRO route in packages/contract/src (ls); portal is demo code (apps/web/src/pro; task 1 is demo only) | contract + api route + migration |
| 24ae L2170 | Item 8 still open: pnpm audit, SAST step, browser smoke in CI, postgres image tag pin | NOT BUILT | .github/workflows/ci.yml has no audit/SAST/smoke; deploy/docker-compose.yml:93 `postgres:16-bookworm` no digest | CI steps + pin digest |
| 24ae L2137 | VITE_API_MODE defaults to mock; web never mounts ApiProvider (Setup route screen, session logout, correction screens all wait on this) | NOT BUILT | apps/web/src/config.ts:13 default "mock"; main.tsx has no ApiProvider | API wiring task (owner/web wiring) |
| 24ac L1895 | Setup screen for WPS route; screen for pay-run account corrections; correction covers account only, not labour id; settlement outside file | NOT BUILT | no web hit for wpsRoute/setWpsRoute/CORRECTION_ in screens (only errors i18n and demo files.ts); api 2015 migration built | screens after API wiring; labour-id correction |
| 24aa L1781 | Payables cuts: supplier IBAN entry not mod-97 checked; no ageing; no supplier threshold test; no field reviews; no `files` XML mime | NOT BUILT (foreign currency, credit notes = task 21 FIN-025; POs = task 17; ageing partly task 3 receivables only) | packages/api/src/payables exists | payables ageing, supplier IBAN check, XML mime |
| 24ad L1989 | Month-end blocked reasons as codes; real PostgreSQL race files for month end | NOT BUILT | strings in plan (month-end-plan.ts) | codes + pg race tests |
| 24ad L1964 | Dry-run `flags`/`skipped` leak employee ref to finance readers without view-pay-cost: decide hide | NOT BUILT (owner/advisor decision open) | routes/month-end.ts | decision + masking |
| 24ad L1996 | Slice F: scope-switch storage (Plan 12 einvoicing_readiness), route, screen; merge ports with Plan 12 provider port | PARTLY | web einvoice/ exists (task 4); no api route/storage found | api storage + route |
| 24ab L1818 | Masking fallback is a pattern: 1-2 digit pay figures in sentences not caught | PARTLY (accepted residual) | ui/maskText.ts | none unless owner wants |
| 24ae L2187 | Item 10 tenant guards remainder: required reviewer, live-membership reviewer, FKs on applied_by, profile rows at signup, signature on apply | PARTLY | migrations 2017, 2018_tenant_guards_review built; rest are "ship conditions for the registry" | registry work with PLT-006 |
| 24ag L2467 | Tenant write side: apply, review, rollback, export, sandbox services, dry-run route, JSON Schema file | PARTLY | contract routes-tenant.ts = read only (4 GET routes); packages/tenant CLI list/validate/lint/diff/scaffold, src/dry-run.ts; migrations 2008 sandboxes. Overlaps task 24 PLT-006 (versions, diff, rollback) but not the apply/review/sandbox routes | decide with 24dm (master repo has no packs) |
| 24ag L2526 | Remaining hard-coded "bank"/"the bank" strings (ratchet baseline, lazy form of seat/page tables); ReqPanel + Exit still say "central bank" for every tenant | PARTLY | tenant-forbidden baseline; recruiting/panels/ReqPanel.tsx:128 "report to the central bank" | lazy seat/page tables; wording via say.ts |
| 24ae L2208 | Item 11: one master key (rotation) | BUILT (see list) | packages/api/src/crypto/rotate.ts, keyring.ts | verify runbook only |
| 24ak L2245 | Owner choice open: Setup privacy areas (retention, due for deletion, removal requests) vs "data never deleted" | OPEN (covered by task 10 item 3, ruling 24dc) | setup/privacy/* exists | see COVERED |
| 24al L2336 | Monitoring only described: GlitchTip install, UAE region, retention (turn off expiry), per-client projects, alerts, uptime monitors, source maps, alert-to-session-to-email chain, no relay/read token | NOT BUILT (ops, not code) | docs/ops/monitoring-runbook.md; apps/web/src/monitor (ErrorsPage/UptimePage), packages/api/src/monitor, migration 2093 built | ops work, owner approval; deploy gated by 24am/24dp |
| 24ae L2075 | `throttle-purge` job has no scheduler; one-day session retention unratified (24ak: archive not delete) | PARTLY | jobs/jobs.ts "external scheduler"; migration 2034_archive_not_delete.sql built | scheduler wiring, owner call |
| 24ah L2595 | Test infra: leftover pg clusters cleanup, files calling openPglite unclosed | PARTLY (text cut at 2600) | tests/global-pg.ts | confirm in LEDGER 2601+ |
| 24u L1727 | Bank-demo extras (salary cards, salary transfer): Claude proposes list after test pass, owner approves | NOT BUILT (owner approval pending) | no hit | produce the proposal list |
| 24u L1728 | El Nilein logo bytes + PDF image drawing in writer (ASCII only); colour confirm #312782 vs #2C3686 | PARTLY | packages/tenant/packs/elnilein.ts; src/pdf/brand-assets git-ignored | image support in PDF writer; owner confirms colour; DEFERRED until repo private |
| 24aj L2450 | Hidden-tab sign-out rule (owner ruling), real API session test, screen reader run, Arabic RTL human look | PARTLY | apps/web/src/session built, e2e/session-reminder.spec.ts | owner ruling; gate fixes (brief release gate lists the timing failure) |
| 24l L1427 | Research asked: insurer WPS (NOT FOUND), outsourcing, VAT life vs general apportionment, corporate tax for insurers | PARTLY | docs/research/2026-11-29-uae-vat-finance-rules.md, uae-intelligence-rules.md; engine vat/apportion.ts; register D01 | check register rows for insurer CT |
| 24ae L2204 | Item 11 recent-MFA before money actions | BUILT | migration 2019_session_recent_mfa.sql, api auth/step-up.ts | (wiring in web waits on API mode) |

## COVERED-BY (not built or partly, a brief owns it)
| Sec | Item | Status | Covered by |
|---|---|---|---|
| 24l L1427 / 24o | Commission clawback | BUILT | commissions/ (clawback 23 files) + intel/pay/holdback |
| 24ad L1989 | Assets and depreciation | BUILT | assets/run.ts, Schedule.tsx (task 3 also) |
| 24ad L1989 | Air-ticket accrual | PARTLY | pay/elements has air ticket; accrual on ledger = task 20 EXP-017 |
| 24ad L1989, 24ac | Month-end web screens (close, sign-off, booking) | NOT BUILT (api routes/month-end.ts built) | COVERED-BY 21 (FIN-009 month-end close) |
| 24aa L1783 | Purchase orders, three-way match | NOT BUILT | COVERED-BY 17 |
| 24aa L1783 | Foreign-currency payables, credit notes | NOT BUILT | COVERED-BY 21 (FIN-025); 5 (multi-currency) |
| 24aa L1783 | Payables web | BUILT (demo) | payables/ (Bills, Suppliers, Payments) |
| 24k L1404 | Temp-worker dispatch | NOT BUILT | COVERED-BY 19 (ATT-026) |
| 24o L1553 | Regulated roles: non-objection, 5-day notice, mandatory exit interview | BUILT | regulated-roles/, intel/workforce/WhatIf.tsx, intel/people/Exit.tsx |
| 24ag L2467 | Config versions, diff, rollback, developer guide | PARTLY | COVERED-BY 24 (PLT-006), 18 |
| 24ae L2208 | Second-step check (SEC-005), per-company keys (SEC-016), headers, residency, security mapping | PARTLY | COVERED-BY 24 |
| 24ae L2156 / 24an | Container deploy kit, backup and restore test | PARTLY | deploy/ exists; COVERED-BY 24 (PLT-015) |
| 24ak L2245 | Privacy removal as policy setting | PARTLY | COVERED-BY 10 item 3; setup/privacy built |
| 24al L2283 | Monitoring backend, IT monitoring page, uptime, alert rules | BUILT-ish | COVERED-BY 10 item 2; apps/web/src/monitor, api/monitor, contract monitor.ts exist |
| 24n L1514 | Arabic unhidden; translations; parity | PARTLY | COVERED-BY 12; language switch in shell/TopBar.tsx; docs/arabic/ |
| 24x L1906 | Arabic letters state "checked by advisor method" | BUILT | packages/api/src/letters/templates.ts ADVISOR_CHECK_LABEL |
| 24n L1498-1532 | Visual finish: four themes, density, motion, Home, People | PARTLY | COVERED-BY 14, 15 (theme has sunlit and oled: theme/tokens.css) |
| 24z L1936 | Full UI/theme/shell upgrade, competitor benchmark | PARTLY | COVERED-BY 14, 15 |
| 24v L1734 | Demo data density, no blank pages, ratchet | BUILT | e2e/blank-pages.spec.ts, blank-allow.ts, docs/verification/2026-11-29-blank-pages.md; release gate B |
| 24q L1601 | Demo tenants for 3 sectors render cleanly | BUILT | packages/tenant/packs zarqan, najma (insurer), mirsal (construction), elnilein; 24dm override |
| 24w L1900 | Hospitality and logistics seed profiles, Dana pack | DEFERRED (owner) | but task 19 UAE-012 asks for hospitality/logistics profiles: conflict to confirm with owner |
| 24m L1456 | Tenant configuration spec | BUILT | docs/specs/2026-11-29-tenant-configuration.md; packages/tenant |
| 24m L1469 | Config pack export/sandbox tenant | PARTLY | see 24ag row; task 18 now removal kit (24dm) |
| 24u L1695 | Theme stays ours; letterhead-only brand; Demo mark | BUILT | packs/elnilein.ts, tenant/demoMark.ts |
| 24r L1605 | Clock selfie/location, tenant setting, retention | BUILT | clock/flow.ts (photoLabel, photo rules), clock/ClockCard.tsx (withdraw consent); register L01-L04 |
| 24s/24t L1619 | Legal register, verifier, advisor decision rows | BUILT | docs/legal/register.md, 2026-11-29-quote-verification.md |

## BUILT (evidence)
| Sec | Item | Evidence |
|---|---|---|
| 24i | Commission hold-back | intel/pay/holdback/ |
| 24i | Shadow-subscription finder | intel/pay (nav "Recurring charges", keywords shadow subscriptions) |
| 24i | Approval-latency heatmap (min group) | intel/governance/LatencyPage.tsx |
| 24i | Role-creep indicator | intel/ops/CreepPage.tsx |
| 24i | PPE and uniform lifecycle | intel/ops/PpePage.tsx |
| 24i | Referral bounty | recruiting/ (Pool, Hub referral) |
| 24i | Emergency roll-call | intel/ops/RollCallPage.tsx |
| 24i | Labour-dispute evidence binder | intel/governance/BinderPage.tsx |
| 24i | Multilingual safety micro-trainings (English only until review) | desk/safety/ |
| 24i | Handbook law-change watch | intel/governance/LawPage.tsx |
| 24i | Geofenced attendance (single fix at clock-in) | clock/flow.ts geofence |
| 24j | Client-site credential passport | intel/governance/PassportPage.tsx |
| 24j | Ghost-employee/payroll-fraud checks | intel/governance/FraudPage.tsx |
| 24j | Step-up approval (demo flow only) | intel/governance/StepUpPage.tsx; api auth/step-up.ts, migration 2019 |
| 24j | Compensation slider | intel/pay/slider/ |
| 24j | Equity/phantom visualiser | desk/equity/ |
| 24j | Fines and Salik | fleet/Lists.tsx Fines; assist/receipt Salik category |
| 24j | Housing and bed space | intel/ops/HousingPage.tsx |
| 24j | Alumni/boomerang | intel/people/Alumni.tsx |
| 24j | Absence shield | desk/cover/ |
| 24k | Recruitment-agency tracker | desk/agency/ |
| 24k | Vendor SLA verifier | desk/vendors/ |
| 24k | Fuel anomaly | desk/fuel/ |
| 24k | Decision post-mortem | intel/people/Decisions.tsx |
| 24k | Relocation timeline | desk/landing/ |
| 24k | Career lattice (engine gratuity only) | intel/pay/lattice/ |
| 24k | Investor/board data room | intel/people/Room.tsx |
| 24k | ESG workforce report | intel/people/Esg.tsx |
| 24k | Whistleblower channel (demo flow, says not anonymous without backend) | intel/people/whistle.ts, Concerns.tsx |
| 24k | Knowledge capture at exit | intel/people/Knowledge.tsx |
| 24l | Sector profile (bank, insurer, SME); WPS by sector | packages/tenant/layers/sectors.ts (bank excluded, insurer unconfirmed, sme required) |
| 24l | Holiday/prayer/Ramadan clash checker | intel/ops/ClashPage.tsx |
| 24l | Rerouted approval inside authority | intel/governance/RoutingPage.tsx |
| 24n | Palette runs actions | shell/actions/core.ts ("Run October pay") |
| 24n | Explain drawer, dark mode, undo toasts, role Home, QR on verification | components/explain, ui/Toast.tsx, people/verify/Codes.tsx QrCode |
| 24n | Split-screen document verification | docread/PagePane.tsx, Review.tsx |
| 24n | Spreadsheet mode, prompt-to-view | desk/table/ |
| 24n | Density toggle | prefs/useDensity.tsx |
| 24n | As-of scrubber | desk/asof/ |
| 24n | See what changed on net pay | netchange/SeeChanged.tsx |
| 24n | Audit old-to-new diff | auditdiff/AuditChanges.tsx |
| 24n | Policy decision trees | desk/trees/ |
| 24n | Draft branches (bonus pools, org) | desk/bonus/, intel/workforce/DraftBoard.tsx |
| 24n | Auto-fix chips | autofix/ (iban, date, name) |
| 24n | Copy-as-slide | ui/chartExport.ts |
| 24n | Event modes (payday, audit) | home/today/mode.ts |
| 24n | Document dropzone; paste-to-draft | docread/DropDocument.tsx; desk/paste/ |
| 24n | Print-and-courier queue | desk/courier/ |
| 24n | Sunlit and OLED themes | theme/tokens.css |
| 24n | Onboarding ramp track | intel/ops/RampPage.tsx |
| 24n | Anonymous pulse with min group | intel/people/Pulse.tsx |
| 24o | Emiratisation optimiser warning (Res. 43/2025) | emirati/words.ts, intel/workforce/Emiratisation.tsx |
| 24aa-24ad | Payables API, correction/re-issue, month-end routes, strict IBAN, signup switch, paging | packages/api/src/payables, routes/month-end.ts, migrations 2015, 1809/1851 |
| 24ad | Migrations 1850/1851 conflict resolved | commit c1ca6beb "one event list, upgrade test" |
| 24ae | Shared throttle store, API/static headers, env refusal, EXIF strip, tenant guard 2017 | migrations 2016, 2017; render.yaml; files/strip-metadata |
| 24ae | ext_code guard; master-key rotation; recent MFA | migration 2020; crypto/rotate.ts; migration 2019 |
| 24ak | Archive not delete | migration 2034_archive_not_delete.sql |
| 24aj | Sign-out reminder | apps/web/src/session |
| 24ag | Tenant read routes, pack tooling | contract routes-tenant.ts, packages/tenant/src/cli.ts |
| 24ah | pglite clone close | tests/helpers/test-db.ts |
| 24ab | Seam text bug in ReqPanel | fixed (text now a template string, ReqPanel.tsx ~203) |

## EXCLUDED (owner or research ruling)
| Sec | Item | Ruling |
|---|---|---|
| 24j L1363 | Meeting-transcript scanning into reviews; comm-pattern profiling; disengagement signals; portal-login bot | 24j, 24l, 24q: privacy/profiling and not-UAE lists |
| 24k L1407 | Wearable health trends for employer; bias model | 24k, 24l |
| 24l L1433 | Not UAE items; another party's licensed activity (quotes, escrow, wage withdrawal, loans, remittance, financing) | 24l, 24q (blocked by law/principle) |
| 24n L1527 | Ambient glow, celebration, gift cards, location rings, withdraw-earned-wage, "MOHRE-compliant" suggestions, default sound, live ops map | 24n |
| 24o L1540 | Dispute-probability percentage; nationality friction profiling; own gratuity escrow, third-party wage advances, attrition radar, per-diem VAT, tenancy verifier, remittance, WPS payroll card | 24o (note: wps-card/"needs licence"); MASTER EXCLUDED rows |
| 24w L1900 | Hospitality/logistics seed profiles | DEFERRED (not excluded) |

## DEFERRED (owner)
24w hospitality/logistics profiles and Dana pack; 24n phase-2 native/connector list; 24u logo bytes until repo private; 24am/24dp live deploy; 24an Neon/Render demo only.
