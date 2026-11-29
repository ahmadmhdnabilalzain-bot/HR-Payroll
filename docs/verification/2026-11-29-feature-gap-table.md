# Feature-gap table: MubinFlow against UAE HR and payroll competitors

Date: 2026-11-29. Branch: `claude/affectionate-carson-0qoxdu` work (analysis
only, no product code changed). Repeat this study before each client
meeting (ledger 24bz): a 100% guarantee that no competitor feature is
missing cannot be given from public pages.

## 1. Summary

### 1.1 What this is

One table of 241 de-duplicated features, grouped in 25 areas. Each row
names the vendors that list the feature, where (source file and line),
our status with evidence, and a recommendation. Vendor wording such as
"compliant" is the vendors' claim and stays in quotes. Our rows say
"built"; nothing here is a claim of legal compliance (24bz).

### 1.2 Totals (counted from the table by script)

| Our status | Rows |
|---|---|
| HAVE (demo and server both exist) | 54 |
| HAVE-DEMO (demo screen only) | 53 |
| HAVE-API (server route only) | 3 |
| PARTLY | 58 |
| NOT BUILT | 56 |
| EXTRA-for-us (we have it, no competitor listed it) | 12 |
| OUT OF SCOPE (not UAE-relevant) | 5 |
| Total | 241 |

Gaps (PARTLY plus NOT BUILT) are 114 rows. Recommendations over all
241 rows:

| Recommendation | Rows | Of which tagged "no ruling" |
|---|---|---|
| BUILD NOW | 23 | 11 |
| LATER (with a named trigger) | 57 | 24 |
| ANSWER (explain in the meeting) | 24 | 0 |
| DECLINE | 24 | 15 |
| None needed (we have it) | 113 | 0 |

"no ruling" marks a row where no owner ruling (24bz, 24cc) covers the
point and the recommendation is my own. Those are listed for the owner
to confirm in section 1.6.

How to read our status. HAVE means a demo screen and a separate server
route both exist and are tested separately. The inventory states that the
web demo never calls the server (inventory, "Read this first", point 1),
so HAVE is not "wired end to end". HAVE-API has no screen.

### 1.3 Coverage per vendor

Counts are rows in this table where the vendor is listed, split by our
status for that row. "Server only" HAVE-API rows are counted under
partly. Rows marked OUT OF SCOPE are shown separately and are not in the
other columns. The share is of rows the vendor was seen to list, not of
everything the vendor sells.

| Vendor (code) | Rows listed | We have fully | Demo only | Partly or server only | Not built | Out of scope | Evidence quality and limits |
|---|---|---|---|---|---|---|---|
| Zoho People and Payroll (ZO) | 126 | 43 | 27 | 33 | 23 | 2 | Richest source: dated release notes and help pages (F2 section 6), screenshots seen as pixels only for crops (SB). Some features are early access. |
| Darwinbox (DB) | 112 | 35 | 31 | 23 | 23 | 2 | Marketing pages and mock-ups; help portal and release notes are login gated (F2 section 8). UAE payroll depth is generic. Many entries are vendor claims. |
| Bayzat (BZ) | 110 | 37 | 23 | 23 | 27 | 1 | Product pages are marketing; many help-centre entries are titles only; screenshots read by OCR only, none seen as pixels (SA section 0). Lulu payroll articles read. |
| Keka (KK) | 97 | 34 | 24 | 20 | 19 | 1 | India-first product; UAE pages and help-index titles; screenshots OCR only (34, none seen). India items excluded. |
| ZenHR (ZN) | 85 | 31 | 21 | 15 | 18 | 4 | Extract-mode page reads; 15 help images seen as pixels (SA). KSA items out of scope. Earned wage access is Saudi wording (F3:161). |
| Paylite (PL) | 81 | 31 | 22 | 13 | 15 | 2 | 12 marketing pages, no help centre found; screenshots overview only (SB). Names such as "EIF" unexplained. |
| HONO (HN) | 77 | 29 | 20 | 10 | 18 | 1 | Mostly module names and vendor claims; no UAE payroll detail found (FB section 9). One screenshot page, mock-ups. |
| Odoo (OD) | 71 | 34 | 18 | 12 | 7 | 0 | Strongest verifiable source: public UAE localisation documentation. Fewer marketing claims. |
| GulfHR (GH) | 58 | 22 | 12 | 8 | 16 | 0 | Single marketing page plus two thin review listings; screenshots mostly old crops. Absence of a feature proves nothing. |
| Yomly (YM) | 53 | 24 | 11 | 11 | 7 | 0 | Nine product pages and help-index titles; screenshots overview only. Says it was once EmiratesHR (CT section 3.11 note). |
| Menaitech (MT), secondary source, unverified | 43 | 19 | 13 | 5 | 6 | 0 | Owner-supplied ChatGPT catalogue only (CT section 3.7). Not opened by us. |
| greytHR (GG), secondary source, unverified | 33 | 18 | 4 | 4 | 7 | 1 | Owner-supplied catalogue only (CT section 3.5); one-line bullets, no depth. |
| Emirates HRM (EH), secondary source, unverified | 21 | 12 | 3 | 2 | 4 | 0 | Owner-supplied catalogue only (CT section 3.11); catalogue itself says to verify the vendor lineage. |
| Oracle HCM (OR) | 17 | 7 | 1 | 4 | 5 | 0 | UAE payroll documentation read in the first pass; 26B and 26D readiness summaries not readable (F3:99). No screenshots. Thin. |
| SAP SuccessFactors (SA) | 10 | 4 | 0 | 3 | 3 | 0 | UAE WPS pages read; marketing pages 404; no screenshots. Thin. |
| Workday (WD), secondary source, unverified | 1 | 0 | 0 | 0 | 1 | 0 | One catalogue table row (CT section 4); nothing else known. |

Reading these numbers. Row counts favour vendors with long, detailed
lists (Zoho, Bayzat) and flatter those with marketing-only pages. A
vendor with a low count is thin evidence, not a thin product.

### 1.4 Top 15 gaps (ordered by buyer risk and rulings, then by vendor count)

| Rank | Gap (row id) | Vendors | Our status | Recommendation |
|---|---|---|---|---|
| 1 | Native mobile app (MB-01) | 13 | NOT BUILT | LATER. Ruling: mobile app later. Trigger: pay run on real data and a client asks. |
| 2 | Custom report builder with scheduling and sharing (AN-02, AN-03) | 9 | PARTLY | BUILD NOW (no ruling). Clients build their own reports. |
| 3 | Multi-entity payroll and legal entities (PR-22, CH-06) | 9 | NOT BUILT | LATER. Trigger: first client with more than one legal entity (no ruling). |
| 4 | Journal export layout and named accounting connectors (IA-01, IA-02, IA-03) | 6 | PARTLY, NOT BUILT | Layout: BUILD NOW (generic and summary only; no Xero or QuickBooks layouts). Named accounting connectors: DECLINE (owner ruling 24ci: accounting is built into the product). ERP connectors (IA-03) stay LATER. |
| 5 | Direct bank payment, status tracking, exchange houses (BP-01 to BP-03) | 3 | NOT BUILT, PARTLY | Interface and demo channel are in build (24bz). Real channel LATER, trigger: client's bank known and template or API details obtained. |
| 6 | Leave salary in advance (LV-08) | 3 | NOT BUILT | BUILD NOW (24cc). |
| 7 | Exit settlement document and termination routes (GS-03, GS-04, GS-05) | 3 | PARTLY | BUILD NOW (24cc), researched and sourced first, no lawfulness claim. |
| 8 | Warnings generated from attendance violations (TA-17, PF-07) | 1 | PARTLY | BUILD NOW (24cc). ZenHR lists it as a vendor claim. |
| 9 | Hiring requisition templates with allowance breakdown (RC-02) | 3 | PARTLY | BUILD NOW (24cc). |
| 10 | GPSSA completion and other UAE schemes (UC-02, UC-03, UC-04) | 6 | PARTLY, NOT BUILT | GPSSA: BUILD NOW after primary source and sign-off. Others LATER. |
| 11 | Air ticket entitlement and claims (LA-05) | 6 | PARTLY | BUILD NOW (no ruling). Core UAE benefit. |
| 12 | 360 feedback, nine-box, succession (PF-03, PF-04, CH-17) | 13 | NOT BUILT | LATER (no ruling). Trigger: performance slice. |
| 13 | Job posting, resume parsing, AI screening (RC-06, RC-07, AI-05) | 9 | NOT BUILT | LATER (no ruling). AI meeting assistant is a separate ruling: later, paid extra (AI-04). |
| 14 | Multi-currency payroll (PR-23) | 8 | NOT BUILT | LATER. Ruling 24cc: only if a client asks. |
| 15 | Attendance devices and face clock-in (TA-03, TA-04) | 9 | PARTLY, NOT BUILT | ANSWER now; LATER per client device model (ruling). |

Also close behind: mid-month salary change (PR-10), bonus input to the
engine (PR-08), salary revision route (PR-09), bulk import commit
(CH-03), per-bank SIF layouts (WP-02) and the learning content library
(LD-01). All are BUILD NOW or LATER in the table.

### 1.5 Owner rulings applied (24bz, 24cc)

| Ruling | How the table applies it |
|---|---|
| No direct bank payment now; interface and demo channel only; real channel per bank later | BP-01 to BP-03: LATER with the trigger; interface and demo channel noted as in build |
| Named accounting connectors | IA-02: DECLINE (24ci); IA-03 (ERP): LATER |
| Mobile app later | MB-01, MB-02: LATER |
| Attendance devices per client | TA-03, TA-04: ANSWER and LATER |
| No staff data erasure | SC-08: DECLINE |
| AI meeting assistant later, paid extra | AI-04: LATER |
| Arabic sweep after the UI | AR-01, AR-02: LATER (Arabic is a visible option now, 24bz) |
| Earned wage access: employee opt-in only, not a headline | LA-04: LATER, opt-in per client policy |
| Multi-currency later | PR-23: LATER, only if a client asks |
| Group insurance, telehealth, pharmacy not ours | BN-03 to BN-05: ANSWER or DECLINE |
| Exit settlement document, termination routes, warnings from attendance, requisition templates, leave salary in advance (now in build) | GS-03, GS-04, GS-05, TA-17, PF-07, RC-02, LV-08: BUILD NOW. Status comes from code, not assumed built. |
| Overtime windows, holiday overtime, tolerance, validated hours, missing-hours days: per client policy | TA-09, TA-10, TA-12: ANSWER, configure when the policy is given |
| Employee-requested end of service or leave encashment is not allowed; the company issues the settlement | LV-07: ANSWER |

### 1.6 Rows where I made the call without a ruling

Fifty rows carry "no ruling" in the note. The main ones for the owner to
confirm: DECLINE for corporate cards (EX-05), accounts receivable (EX-09),
salary cards (BP-04), project billing (TA-14), AI app builder (AI-07),
predictive attrition (AN-05) and auto-rostering (TA-08); BUILD NOW for
suspension (CH-08), bulk import commit (CH-03), mid-month salary change
(PR-10), bonus input (PR-08), revisions route (PR-09), report builder
(AN-02), air tickets (LA-05), journal export layout (IA-01) and
reconciliation of SIF results (WP-07); LATER for multi-entity (PR-22).

### 1.7 Honest limits of this table

- It is built from our research files, not from fresh reading of vendor
  pages. I did not open, trial or demo any competitor product.
- Vendor claims are unverified. Many AI and compliance lines are
  marketing wording. Title-only help entries prove a document exists,
  not depth.
- Screenshots: most were read by OCR or caption, not seen as pixels
  (SA: Keka 0, Bayzat 0, GulfHR 0, ZenHR 15 seen; SB: crops of rendered
  pages). I read the screenshot files at section level (method, counts,
  shortlists) and cite them as `SA§` and `SB§`, not by line.
- Three vendors (Zoho, Darwinbox, HONO) have login-gated or 404 pages
  noted in the research files; SAP and Oracle are thin; Workday is one
  catalogue row.
- The owner-supplied catalogue (CT) is secondary tier and unverified. It
  adds greytHR, Menaitech, Emirates HRM and Workday. It lists no sources
  per feature and mixes "advertised" with "should have".
- Our status comes from the feature inventory (HEAD 73eed004, 271
  features), plus my own greps where noted. I ran no tests or type
  checks. The inventory marks 'built, both' as not wired together.
- The advantage notes (`competitor-advantage-product.md`) are used for
  competitor claims only. Three of their statements about us are stale at
  HEAD: the pay run now calls the engine
  (`packages/api/src/payroll/compute.ts`, import of `calculateRunPayslip`
  and the comment at line 46-48), Arabic is a visible option (24bz), and
  GPSSA is computed with limits (inventory 10.04, 19.08).
- Row counts per vendor count my consolidated rows, not each vendor's own
  bullet count (those are in the research files' count sections).

### 1.8 Not features: trust and commercial gaps

The 18 rows G01 to G18 in `competitor-advantage-trust.md` (independent
attestation, penetration test, UAE hosting, contract paper, uptime,
recovery targets, support, company size, references, running as a real
service, bank-grade deployment, change control, sign-on breadth, mobile
apps, pipeline scanning, bank payments, privacy paper, published API
documentation) are not product features. They are excluded from every
total above. Read that file for them. Two overlap with this table:
mobile apps (MB-01) and bank payments (BP-01).

### 1.9 Questions to ask before a client meeting (checklist)

Taken from the owner-supplied catalogue, section 8 (vendor demo
scenarios) and the Bayzat "questions to investigate" list (catalogue
line 487). Our answer today:

| Scenario | Today | Row |
|---|---|---|
| New UAE employee with a complex salary structure | Yes, demo | PR-04 |
| Full payroll month with overtime and unpaid leave | Yes, server pay run uses the engine | PR-01, TA-09 |
| Actual SIF file and bank compatibility | SIF yes; bank layouts only for the client's bank when known | WP-01, WP-02 |
| GPSSA contribution for an eligible employee | Computed; unpaid-leave reduction and late additions not computed | UC-02 |
| Gratuity and full final settlement | Yes; signed settlement document in build | GS-01, GS-02, GS-03 |
| Off-cycle adjustment with audit trail | Yes, demo; audit trail built | PR-07, SC-04 |
| Onboard an employee and collect documents | Yes | OB-01, OB-02 |
| Salary certificate and NOC from templates | Yes | DL-03 |
| Passport, visa and Emirates ID expiry notices | Yes | DL-01, UC-06 |
| Transfer between two legal entities | No (no multi-entity) | CH-06 |
| Custom approval workflow with levels | Sign-off levels yes; free-form builder no | AD-02, AD-03 |
| Connect a real biometric machine | Not now; per client device model | TA-03 |
| Shifts for three employee groups | Yes | TA-07 |
| Track site staff by GPS or geofence | Yes | TA-02 |
| Attendance corrections and overtime approval | Yes | TA-06, TA-09 |
| Attendance and overtime reports | Yes | AN-01 |
| Create a vacancy and show the pipeline | Yes | RC-01, RC-03 |
| Upload CVs and show screening | No (no resume parsing) | RC-07 |
| 360 review | No | PF-03 |
| Surveys and recognition | Partly; recognition no | SE-03, SE-04 |
| Employee mobile application | No native app; phone layouts only | MB-01 |
| Expense claim with receipt, reimbursement via approval | Yes | EX-01 |
| Payroll journals with GL mapping | Yes, through the client's chart | PR-30 |
| ERP or accounting integration | No named connector; accounting connectors declined (24ci) | IA-02, IA-03 |
| API, webhooks, data export | Yes | IA-05 |
| Role permissions at module and field level | Roles and grants yes; field level partly | SC-01 |
| Full audit log of salary changes | Yes, hash-chained | SC-04 |
| Hosting location, backups, security | See trust document, not a feature | 1.8 |
| Multi-company and multi-branch reporting | Branch yes; multi-company no | CH-05, CH-06 |
| Implementation and data migration | Import check only; commit and rollback to build | CH-03, AD-06 |
| Bayzat: SIF and the target bank's workflow | Per-bank layouts when bank known | WP-02 |
| Bayzat: accounting journals and GL mapping | Yes | PR-30 |
| Bayzat: which finance functions are native | Payables, ledger, reconciliation native; cards and receivables not offered | EX-08, EX-05 |

### 1.10 Rows I could not classify with confidence

These carry status PARTLY with recommendation ANSWER and need a check of
our screen or code before the meeting; the research was caption-only or
the inventory is silent:

- Contingent staff and private profiles (CH-07), dotted-line manager
  (CH-15), per-field history (CH-13).
- Split shifts (TA-07), hourly leave (LV-05), pause and resume of loan
  instalments (LA-01), password-protected payslip email (PR-02).
- Recurring scheduled earnings (PR-29), bulk document generation (DL-08),
  per-employee missing-document list (DL-02), SLA tiers on the help desk
  (AD-01), named SSO providers (SC-02).
- Items found only in screenshots by OCR or caption (SA§7, SB§4) and
  therefore not classed as gaps with confidence: skills-matrix approval,
  Bayzat category-level spend controls, profile settings.

## 2. Legend

Vendor codes: BZ Bayzat, ZN ZenHR, PL Paylite, YM Yomly, KK Keka, GH GulfHR,
ZO Zoho (People and Payroll), DB Darwinbox, HN HONO, OD Odoo, SA SAP
SuccessFactors, OR Oracle HCM, GG greytHR, MT Menaitech, EH Emirates HRM,
WD Workday. GG, MT, EH, WD come from a secondary source and are unverified.

Source codes (all under `docs/research/`, file prefix
`2026-11-29-competitor-`):

- FA = `features-a.md` plus line number (for example FA106 is line 106).
- FB = `features-b.md` plus line; FB§5.n is item n of its section 5.
- F2 = `features-b2.md` plus line (written F2:line).
- F3 = `features-b3.md` plus line (written F3:line).
- SA§7.n and SB§4.n = item n of the short list in `screenshots-a.md` section
  7 and `screenshots-b.md` section 4 (section-level only).
- CT-x = `2026-11-29-competitor-catalogue-chatgpt-owner-supplied.md`, with
  section letter or number (secondary, unverified). That file is on
  origin, branch `claude/affectionate-carson-0qoxdu`, not in this worktree.

Our status: HAVE (demo and server), HAVE-DEMO, HAVE-API (server only, no
screen), PARTLY, NOT BUILT, EXTRA (we have it, competitors do not list
it), OOS (out of scope, not UAE-relevant). "inv n.nn" is a row id in
`docs/verification/2026-11-29-feature-inventory.md`.

Recommendation: BUILD NOW; LATER (the Note gives the trigger); ANSWER
(explain in the meeting); DECLINE.

## 3. Full table

| ID | Feature | Vendors | Sources | Ours | Evidence (inv = feature inventory row) | Recommendation | Note |
|---|---|---|---|---|---|---|---|
| CH-01 | Employee records, directory, search, profile | BZ ZN PL YM KK GH ZO DB HN OD GG MT EH | FA56,FA226,FA361,FA476,FA579,FA704,FB62,F2:263,CT-3.5,CT-3.7,CT-3.11 | HAVE | inv 1.01-1.05, 1.16 | — |  |
| CH-02 | Custom fields on records | BZ ZN YM ZO DB | FA60,FA226,FA478,FB66,F2:45 | HAVE-DEMO | inv 1.11 (records do not yet read fields everywhere, unverified) | — | Finish wiring when UI is frozen |
| CH-03 | Bulk import and export of employee data | BZ ZO DB KK | FA59,FB68,F2:63 | PARTLY | inv 1.18 (file check only, no commit or rollback) | BUILD NOW | Needed for any real client load; no ruling |
| CH-04 | Prior-payroll opening balances and history import (mid-year switch) | ZO | FB64,FB65,F2:617 | PARTLY | inv 1.18; setup.parallel is a report | BUILD NOW | Same slice as import commit; no ruling |
| CH-05 | Multiple branches and work locations | BZ ZN PL YM KK GH ZO DB HN OD MT | FA60,FA579,FB67,F2:280,CT-3.7 | HAVE-DEMO | inv 2.03 sites, 1.13 cost centres | — |  |
| CH-06 | Multiple legal entities under one account | BZ KK ZO DB HN OD GH MT | FA60,FA579,FB117,F2:280,CT-3.6 | NOT BUILT | inv 7.23 (no multi-entity) | LATER | Trigger: first client with more than one legal entity; no ruling |
| CH-07 | Employee categories incl. contingent staff and private profiles | KK | SA§7.8 | PARTLY | inv 1.03 terms of employment; contingent and private profiles not verified | ANSWER | Caption-only evidence; confirm need with client |
| CH-08 | Lifecycle state: suspension | ZN GH | FA227,CT-3.6 | NOT BUILT | no match for suspension in packages/api/src | BUILD NOW | Pairs with 24cc disciplinary build; no ruling on suspension itself |
| CH-09 | Transfers between department, branch | PL ZO GH MT OR | FA361,F2:432,CT-3.7 | HAVE-DEMO | inv 4.10 staff moves | — | Entity transfer needs multi-entity |
| CH-10 | Dependants and family records | GH MT | CT-A | HAVE-DEMO | inv 1.10 | — |  |
| CH-11 | Probation tracking and confirmation | BZ HN KK | FA64,F2:301,FA592 | HAVE-DEMO | inv 1.08, 12.09; engine/src/employment/probation.ts | — |  |
| CH-12 | Skills and competency profiles | PL KK OD DB | FA362,FA641,F3:82,F2:195 | HAVE-DEMO | inv 13.02 skills register | — |  |
| CH-13 | Effective-dated records with history | OD DB HN | FB425,F2:183,F2:266 | PARTLY | inv 1.19 as-of view; per-field history not verified | ANSWER | Demonstrate as-of view and audit trail |
| CH-14 | Org chart, positions, matrix and dotted line | BZ ZN PL KK DB HN ZO | FA67,FA232,FA369,FA584,FB189,F2:280 | HAVE-DEMO | inv 2.01-2.03; dotted line not verified | — |  |
| CH-15 | Org restructure sandbox with cost impact | DB HN KK | FB§5.14,F2:271,SB§4.10 | EXTRA | inv 2.04, 7.19 | — | Ours is ahead |
| CH-16 | Manpower planning and headcount budget that gates hiring | PL HN GH MT | FA417,F2:270-274,CT-3.7 | HAVE-DEMO | inv 2.06, 4.13 (people.hiring-budget) | — | HONO blocks a position without budget; check ours gates |
| CH-17 | Succession planning, talent pools, nine-box | ZN PL DB HN GH MT ZO SA | FA233,FA422,F2:192,F2:370,F2:179,FB361 | NOT BUILT | inv 12.10 not built; inv 2.05 lattice and 2.07 bus-factor are nearest | LATER | Trigger: performance slice (plan 10 item 13) |
| TA-01 | Clock in and out (web, phone, kiosk) | BZ ZN PL YM KK GH ZO DB HN OD GG MT EH | FA91,FA249,FA386,FA599,F2:85,F3:59,CT-3.5 | HAVE | inv 6.01 | — |  |
| TA-02 | Geofence, IP restriction, work sites | BZ ZN PL KK GH ZO DB OD MT | FA91,FA249,FA720,F2:481,F2:86,SB§4.5 | HAVE | inv 6.04 | — |  |
| TA-03 | Biometric and RFID device integration | BZ ZN PL YM KK GH ZO HN MT | FA98,FA250,FA386,FA496,FA600,FA720,F2:318 | PARTLY | inv 6.17 device settings only; no ZKTeco or BioTime code found | ANSWER | Ruling: devices per client; LATER trigger: client names device model |
| TA-04 | Face recognition or selfie clock-in with liveness | BZ GH HN | FA91,FA721,F2:318 | NOT BUILT | none found | LATER | With devices per client; trigger: client device model |
| TA-05 | QR code attendance | ZN | FA250,CT-3.3 | NOT BUILT | none found (kiosk exists) | LATER | Trigger: client wants site QR; no ruling |
| TA-06 | Attendance corrections and missing punch with approval | BZ ZN PL ZO HN | FA92,FA252,FA387,F2:482,F3:165 | HAVE | inv 6.03 | — |  |
| TA-07 | Shifts, rosters, rotation, split shifts, swaps | BZ ZN PL YM KK ZO HN OD GG MT | FA95,FA251,FA385,FA497,F2:491,F2:320,CT-3.7 | HAVE | inv 6.05-6.07; engine/src/time (breakMinutes) | — | Split shifts not separately verified |
| TA-08 | Auto-rostering from skills and labour law, auto-replacement | HN DB | F2:321,F2:91 | NOT BUILT | none found (6.05 rosters built by people) | DECLINE | Vendor claim, low value now; revisit if asked; no ruling |
| TA-09 | Overtime rules by window, holiday and night premium | BZ ZN PL KK OD DB ZO | FA93,FA253,FA601,F3:60,F2:96 | PARTLY | inv 7.11, 6.11 overtime lines and approval built; windows are policy | ANSWER | 24cc: per client policy, configuration; apply when policy given |
| TA-10 | Attendance tolerance, validated hours only feed pay, missing-hours days | OD | F3:56,F3:58 | PARTLY | engine/src/time/day-sheet.ts; tolerance setting not verified | ANSWER | 24cc: per client policy; configure when given |
| TA-11 | Overtime converted to time-off balance | OD ZO PL DB | F3:53,F2:474,FA385,F2:96 | HAVE-DEMO | inv 5.07 comp-off days | — |  |
| TA-12 | Break management, grace periods, penalties | BZ PL YM ZO | FA91,FA92,FA496,F2:490 | PARTLY | engine day-sheet breakMinutes; grace and penalty per policy | ANSWER | Per client policy (24cc) |
| TA-13 | Timesheets (daily, weekly, approval) | BZ ZN PL KK GH ZO OD MT | FA96,FA255,FA388,FA602,F2:493 | HAVE-API | inv 6.09-6.10 (API, no demo screen) | — |  |
| TA-14 | Project timesheets with client billing and invoicing | BZ PL KK ZO GH | FA97,FA388,FA690,F2:498 | NOT BUILT | none found | DECLINE | Project billing is a services-automation product; no ruling |
| TA-15 | Work-from-home evidence and remote attendance | OD | F3:81 | EXTRA | inv 6.12, 24.15 desktop agent with consent | — |  |
| TA-16 | Muster roll and emergency roll-call | ZO | SB§4.5 | PARTLY | inv 6.14 (push, WhatsApp, SMS are seams) | LATER | Trigger: channel connectors live |
| TA-17 | Attendance anomaly detection and disciplinary recommendations | ZN | FA254,F3:167 | PARTLY | inv 12.08 warnings (demo), 18.08 anomaly checks; no link from attendance | BUILD NOW | 24cc: warnings generated from attendance violations |
| TA-18 | Predictive absence analytics, time-theft claims | HN DB | F2:324,F2:93 | NOT BUILT | none found | DECLINE | Vendor claim; no ruling |
| LV-01 | Leave requests, approvals, balances, team calendar | BZ ZN PL YM KK GH ZO DB OD GG MT EH | FA82,FA245,FA381,FA492,FA596,FA717,F2:468,CT-3.5 | HAVE | inv 5.01-5.04, 5.10 | — |  |
| LV-02 | Leave types incl. Hajj, parental, compassionate, study | BZ PL ZO OD | FA82,FA381,F2:469,CT-D | HAVE | engine/src/rules/leave-pack.ts, engine/src/leave/balance.ts | — |  |
| LV-03 | Accrual, carry-over, eligibility, blackout, negative balance | BZ PL KK ZO DB OD | FA83,FA381,FA596,F2:476,SA§7.2 | HAVE | inv 5.02 | — |  |
| LV-04 | Statutory sick-leave pay bands in the payslip | OD | FB444 | HAVE | packages/engine/src/explain/payroll-catalog.ts:26 (leave.sick), engine/src/payroll/days.ts | — |  |
| LV-05 | Hourly leave and half days | BZ DB OD GH | FA85,F2:78,F3:49 | PARTLY | not verified in inv 5.02 | ANSWER | Check against the policy form before the meeting |
| LV-06 | Leave encashment (HR-run) | BZ ZN KK PL YM | FA83,FA263,FA505 | HAVE-DEMO | inv 5.05; engine validates inside settlement | — |  |
| LV-07 | Employee-requested leave or EOSB encashment with limits | ZN | F3:155,F3:156 | HAVE-DEMO | inv 5.05 (company-issued) | ANSWER | 24cc: not requested by the employee; company issues the settlement |
| LV-08 | Leave salary in advance, requested before a vacation | ZN ZO KK | FA262,FA610,F2:632 | NOT BUILT | no code match (only a nav label in apps/web/src/nav/areas/checks.ts) | BUILD NOW | 24cc ruling; applied per client policy |
| LV-09 | Leave liability and leave salary report | BZ ZO | FA113,F2:676 | HAVE-DEMO | inv 5.06, 18.14 | — |  |
| LV-10 | Public holidays by location, Ramadan hours | ZO ZN OD | F2:478,FA326 | HAVE | inv 5.09 | — |  |
| LV-11 | Overlap and minimum-cover detection | BZ OD ZO | FA86,F3:50 | HAVE | inv 5.10, 24.12 | — |  |
| LV-12 | Leave grants, Bradford score, stress days | ZO OD | F2:475,F2:477,SB§4.4 | PARTLY | inv 5.07 grants; Bradford and stress days not found | LATER | Trigger: client asks; no ruling |
| LV-13 | Calendar sync with Google and Outlook | BZ ZO YM | FA86,F2:471,FA493 | PARTLY | inv 5.11 ICS feed (outbound only) | LATER | Trigger: two-way sync requested; no ruling |
| PR-01 | Monthly pay run with review and sign-off | BZ ZN PL YM KK GH ZO DB HN OD SA OR GG MT EH | FA101,FA605,FB100,F2:102,CT-3.5 | HAVE | inv 7.01; packages/api/src/payroll/compute.ts uses the engine (calculateRunPayslip) | — | Demo and server not wired together (inventory point 1) |
| PR-02 | Payslips (PDF, email, design, signature image) | BZ ZN KK ZO DB HN YM OD OR | FB393,F3:188,F2:109,FA606,F2:633 | HAVE | inv 7.02 | — | Password-protected email not verified |
| PR-03 | Payslip explained in plain language | HN | F2:335 | EXTRA | inv 24.01 why this number, 24.02 not-computed list | — | Ours is ahead |
| PR-04 | Salary structures, components, formula builder | BZ ZN PL YM KK ZO DB HN OD MT | FA101,FA391,FA500,FB63,F2:107,F2:333 | HAVE-DEMO | inv 7.15, 10.03 | — | Formula builder not verified |
| PR-05 | Pay categories assigned by policy (country, citizenship) | YM | F3:187 | PARTLY | inv 7.15, tenant rule packs 24.05 | ANSWER | Explain per-client policy layering |
| PR-06 | Multiple pay cycles and pay groups | BZ YM KK ZO DB PL GH | FA102,FA500,FA605,F2:614 | HAVE-DEMO | inv 7.15, 7.16 | — |  |
| PR-07 | Off-cycle and extra runs, instant pay | ZO DB OD KK | FB107,F2:110,F3:461,FA614 | HAVE-DEMO | inv 7.14 | — |  |
| PR-08 | Bonus runs, variable pay, commissions | ZO PL OD BZ | FB103,FA394,F3:457,FA101 | HAVE-DEMO | inv 7.06-7.07; engine takes no bonus input (not-computed.ts); server adds one-offs only | BUILD NOW | Bonus input to engine; no ruling |
| PR-09 | Salary revision with effective and payout month, arrears | ZO KK PL | F2:616,FB105,FA606 | HAVE-DEMO | inv 7.05 (no revision route) | BUILD NOW | Server route for revisions and arrears; no ruling |
| PR-10 | Mid-month salary change proration | KK ZO | FA606,FB105 | NOT BUILT | engine/src/payroll/not-computed.ts lists it | BUILD NOW | Correctness item; no ruling |
| PR-11 | Retroactive adjustment after approval | DB OR ZO | FB206,FB390 | HAVE | inv 7.04 account corrections (signed, MFA) | — |  |
| PR-12 | Pay run recall, revert or void | ZO OR DB | FB101,FB391,FB207 | HAVE | inv 7.01 route /void; 7.03 history | — |  |
| PR-13 | Selective payments (some now, rest later) | ZO | FB102 | PARTLY | inv 7.17 salary hold and release | ANSWER | Hold and release covers it |
| PR-14 | Salary hold and release, withhold import | ZO KK DB | FB104,SA§7.1,SB§4.7 | HAVE-DEMO | inv 7.17 | — |  |
| PR-15 | Payroll verification chain, maker-checker, blocking pending tasks | DB HN KK ZO | F2:108,F2:116,F2:331,SB§4.2 | EXTRA | inv 7.01 chain, 16.06, 24.03 no repeat signer | — | Ours is ahead |
| PR-16 | Unpaid leave deduction (days x gross / 30, fixed LOP) | OD KK | FB447,FA611 | HAVE | packages/engine/src/payroll/days.ts; not-computed.ts lists GPSSA unpaid-leave reduction only | — |  |
| PR-17 | Payable units (hourly, daily, per-piece); paid outside payroll | KK | SA§7.1 | PARTLY | inv 7.17; per-piece units not found | LATER | Trigger: client with piece-rate staff |
| PR-18 | Employee net cost incl. employer costs | OD DB | FB466,F2:113 | HAVE-DEMO | inv 18.03 employer cost | — |  |
| PR-19 | Payroll cost analytics, cost-to-budget, variance | DB ZO OD HN | FB212,F2:117,FB158,FB213 | HAVE-DEMO | inv 18.02-18.03 | — |  |
| PR-20 | Offer simulation and salary configurator | OD | FB486,FB491 | PARTLY | inv 7.18 pay-run what-if only | LATER | Trigger: recruiting slice; no ruling |
| PR-21 | Compensation planning, merit simulation, pay equity | DB ZO | F2:181,F2:185,F2:186,FB130 | HAVE-DEMO | inv 7.20-7.22 | — |  |
| PR-22 | Multi-entity payroll (one run per trade licence) | BZ KK DB HN ZN PL YM OD GG | FA110,FA609,FB295,FB459 | NOT BUILT | inv 7.23 | LATER | Trigger: first client with more than one legal entity; no ruling |
| PR-23 | Multi-currency payroll and FX | BZ ZN YM KK ZO DB HN GG | FA111,FA259,FA501,FA613,F2:615 | NOT BUILT | inv 7.24 | LATER | Ruling 24cc: only if a client asks |
| PR-24 | Personal income tax, ILOE premium | CT-G | CT-G | PARTLY | not-computed.ts: income tax n/a, ILOE not computed (no primary source) | LATER | Trigger: primary source read and advisor sign-off |
| PR-25 | Sanction-deduction limit and alimony ranking | DB | FB210 | PARTLY | not-computed.ts lists both as not computed | LATER | Trigger: primary source obtained |
| PR-26 | Deduction lawful basis recorded when applied | DB | FB210,FB§5.2 | PARTLY | inv 7.09 deductions; basis text not verified | BUILD NOW | Fits the trace design; no ruling |
| PR-27 | Ramadan hours and 144-hour rule in pay | CT-G | CT-G | PARTLY | not-computed.ts lists both | LATER | Trigger: client policy given (24cc) |
| PR-28 | Salary package templates, CTC proration | ZN DB ZO | F3:157,F2:113,FB63 | HAVE-DEMO | inv 7.15 | — |  |
| PR-29 | Recurring scheduled earnings (quarterly, annual) | ZO | F2:618 | PARTLY | inv 7.09 recurring charges; recurring earnings not verified | ANSWER | Check |
| PR-30 | Payroll accounting journals with GL mapping | BZ ZN PL YM ZO OD KK GH MT | FA110,FA267,FA452,FB165,F3:116,FA608 | HAVE | inv 20.06, 20.01 (posts through client chart of accounts, 24bz) | — |  |
| PR-31 | Gig and contractor payments | DB | F2:112 | PARTLY | inv 19.15 contractor signals, 8.12 other payments | ANSWER | Explain |
| PR-32 | Managed payroll as a service | YM DB | FA567,F2:105 | NOT BUILT | a service, not a product feature | DECLINE | No ruling |
| WP-01 | SIF generation with MOL checks | BZ ZN PL YM KK GH ZO DB OD SA OR GG EH MT | FA119,FA270,FA403,FA510,FA619,FA729,FB120,FB217,FB474,F3:88 | HAVE | inv 8.01, 8.03; packages/wps | — | "compliant" is the vendors' wording |
| WP-02 | SIF layouts for named banks and exchange houses | ZO YM SA | F2:641,F2:642,F3:189 | PARTLY | inv 8.01 (routing table has banks only) | BUILD NOW | Per-bank layouts when the first client's bank is known (24bz) |
| WP-03 | Non-SIF bank salary file | ZO YM HN OD | FB121,F3:189,F2:339 | HAVE | inv 8.02 | — |  |
| WP-04 | EIF file generation | PL | FA403 | NOT BUILT | none found | LATER | Trigger: primary source on EIF read and a client needs it |
| WP-05 | WPS 85 percent per-employee check before finalising | DB | FB218,FB§5.1 | NOT BUILT | not-computed.ts lists the WPS 85% test | LATER | Trigger: primary source (vendor claim only) |
| WP-06 | WPS route (required or excluded) and late-file fine | BZ ZN | CT-G | HAVE | inv 8.04, 19.07 | — | Banks may be excluded; show the route setting |
| WP-07 | SIF reconciliation and rejected-record handling | OR | FB401,CT-G | PARTLY | inv 8.05 result lines pasted by a person; no auto reconcile | BUILD NOW | Fits the channel interface of 24bz; no ruling |
| GS-01 | UAE gratuity (21 and 30 days, by contract and reason) | BZ ZN PL YM KK GH ZO SA OR OD GG MT EH | FA106,FA264,FA325,FA502,FB129,FB349,FB397,FB462 | HAVE | inv 7.12; packages/engine/src/gratuity.ts | — | No lawfulness claim |
| GS-02 | Final settlement (notice, leave pay, gratuity, dues) | BZ ZN PL KK ZO OD HN DB GH MT | FA107,FA108,FA264,FA606,FB110,F3:153 | HAVE | inv 7.13; API POST /v1/exits/{id}/settlement | — |  |
| GS-03 | Settlement document signed by the employee, then cancellation | ZO | F2:630,SB§4.1 | PARTLY | figures exist (7.13); signed document and cancellation step not seen | BUILD NOW | 24cc: exit settlement document, UAE procedure researched and sourced first |
| GS-04 | Termination routes: performance, company closure, with compensation | SA OR | FB350,FB391 | PARTLY | inv 19.17 notice rules (engine only), 4.05 exit workflow | BUILD NOW | 24cc: research UAE rules, program them, sourced; no lawfulness claim |
| GS-05 | Notice shortfall and penalty (leaving without notice) | SA ZO | FB350,SB§4.6 | PARTLY | inv 19.17 engine rules; no screen | BUILD NOW | Part of the termination-routes build |
| GS-06 | Bulk final settlement import; resettlement for exited staff | ZO | F2:627,F2:628,F2:629,SB§4.1 | NOT BUILT | none found | LATER | Trigger: client closes a site or exits many staff; no ruling |
| GS-07 | Gratuity liability and provisions calculator | ZN ZO DB | FA263,F2:656,F3:147 | HAVE-DEMO | inv 10.07, 18.14 | — |  |
| GS-08 | Loan eligibility based on accrued gratuity | ZO | F2:659 | NOT BUILT | none found | LATER | Trigger: client loan policy asks; no ruling |
| GS-09 | End-of-service savings scheme DEWS (DIFC) | OD ZO KK | FB484,F2:658,FA632 | NOT BUILT | no match for DEWS in the repo | LATER | Trigger: client in DIFC; in scope (UAE) |
| LA-01 | Loans with instalments, pause and resume | BZ ZN PL YM KK ZO DB GH GG MT | FA104,FA260,FA392,FA612,F2:662,F2:665 | HAVE | inv 7.08; pause and resume not verified | — |  |
| LA-02 | Salary advance with automatic recovery | OD YM PL ZO MT | FB460,F3:193,FA392 | HAVE | inv 7.08 | — |  |
| LA-03 | Loan request from the portal | BZ ZN ZO DB GG | FA104,F2:667,FB209 | HAVE-DEMO | inv 7.08 (request flow in the demo) | — |  |
| LA-04 | Earned wage access (mid-month draw) | ZN | F3:161 | NOT BUILT | inv 8.08 text names it in the master list only | LATER | 24cc: employee opt-in only, not a headline; trigger: client policy asks |
| LA-05 | Air ticket entitlement and claims | BZ ZN PL YM KK GH | FA140,FA263,FA365,FA519,FA610,FA611 | PARTLY | contract/src/exits.ts:38 flags air-ticket entitlement; ledger accounts.json has air-ticket provision; no claim flow | BUILD NOW | Core UAE benefit; no ruling |
| EX-01 | Expense claims, receipts, categories, approval, pay in run | BZ ZN PL YM KK GH ZO DB OD GG MT EH | FA135,FA278,FA411,FA517,FA626,FB125,F3:78,CT-L | HAVE | inv 9.01 (VAT-aware); API POST claims | — |  |
| EX-02 | Expense policy, limits, pre-spend budgets, duplicate checks | DB BZ ZO OD | F2:132-140,FA136,F2:513,FB481 | HAVE-API | inv 9.02 expense policy (API); location-based budgets and GPS mileage not found | LATER | Trigger: client policy needs mileage; no ruling |
| EX-03 | Receipt OCR and capture | BZ YM ZO OD DB | FA135,FA563,F2:511,FB481 | HAVE-API | inv 9.07; inv 3.10 reader is text-layer only | LATER | Trigger: service OCR connector chosen (docread/reader.ts seam) |
| EX-04 | Business travel requests and travel desk | BZ ZN KK DB | FA140,FA278,FA627,F2:135 | HAVE-DEMO | inv 9.05 | — |  |
| EX-05 | Corporate cards (virtual and physical) with limits | BZ | FA136,CT-L | NOT BUILT | none; advantage-product G12 | DECLINE | No ruling; regulated product, not HR software (own recommendation) |
| EX-06 | Expense advances against trips | DB KK | F2:139,FA626 | PARTLY | inv 7.08 advances (loans) | ANSWER | Advance covers it |
| EX-07 | Mileage and fuel expenses | KK DB OD | FA626,F2:136,FB487 | HAVE-DEMO | inv 9.06 fuel card fills; per-mileage not found | — |  |
| EX-08 | Accounts payable and supplier payments, invoice OCR | BZ | FA138,CT-L | HAVE | inv 8.11, 20.03, 20.04 (suppliers, bills, e-invoice import) | — | Ours is ahead on controls (24.03) |
| EX-09 | Accounts receivable, client invoices | BZ KK | FA139,FA690 | NOT BUILT | inv 20.10 | DECLINE | No ruling; outside HR and payroll scope (own recommendation) |
| EX-10 | Purchase orders and three-way match | OD | FB513 | PARTLY | inv 20.09 | LATER | Trigger: finance module in client scope |
| RC-01 | Requisitions with approval and budget | BZ ZN PL KK DB HN OD GH MT | FA148,FA417,F2:151,F2:352,CT-B | HAVE | inv 11.01, 4.13 | — |  |
| RC-02 | Requisition form with job-description template, allowance breakdown, experience, nationality | DB HN MT | F2:152,F2:354,CT-3.7 | PARTLY | inv 4.13, 11.01 requisition built; template and allowance fields not verified | BUILD NOW | 24cc: requisition templates (e.g. teller), referral can sit on it |
| RC-03 | Candidate pipeline, applications, kanban | BZ ZN PL YM KK GH ZO DB HN OD MT | FA148,FA283,FA418,FA636,F3:66 | HAVE | inv 11.02 | — |  |
| RC-04 | Interview scheduling and scorecards | BZ ZN PL KK DB HN OD | FA288,FA418,F2:165,F2:359,F3:67 | HAVE | inv 11.03 | — |  |
| RC-05 | Offer letters, approval, e-sign, hire to employee | ZN KK DB HN OD ZO GH | FA292,FA587,F2:162,F2:360,F3:69,F3:70 | HAVE | inv 11.04, 1.03 | — |  |
| RC-06 | Job posting to boards and career page | BZ ZN PL KK DB HN ZO OD GH | FA150,FA285,FA286,FA637,F2:353,F3:65 | NOT BUILT | inv 11.08 (seam in ReqPanel.tsx) | LATER | Trigger: client wants posting; plan 8 deferred item; no ruling |
| RC-07 | Resume parsing, AI matching and ranking | BZ ZN PL KK GH DB HN ZO OD | FA149,FA284,FA418,FA636,F2:157,F2:355 | NOT BUILT | inv 11.09 | LATER | Trigger: AI slice scheduled; no ruling |
| RC-08 | Video interviews and skill assessments | BZ ZN ZO | FA149,FA288,FA289,F2:525 | NOT BUILT | none found | DECLINE | Third-party tools; connect later; no ruling |
| RC-09 | Referral programme with rewards | ZN OD DB MT | FA287,F3:74,F2:154 | HAVE-DEMO | inv 11.07 | — | 24cc: referral can sit on requisitions |
| RC-10 | Recruitment analytics (time to hire, source) | BZ ZN KK ZO DB HN | FA151,FA291,F2:164,F2:362 | HAVE-DEMO | inv 11.06 | — |  |
| RC-11 | Background verification integration | HN KK ZO | F2:297,FA691,F2:525 | NOT BUILT | none found | LATER | Trigger: client names a verification vendor; no ruling |
| OB-01 | Onboarding checklists, tasks, welcome | BZ ZN PL YM KK GH ZO DB HN OD GG MT EH | FA76,FA241,FA377,FA592,F2:58,F2:288,F3:70 | HAVE | inv 4.01-4.03 | — |  |
| OB-02 | Pre-joining document collection and e-sign | ZO DB HN OD | F2:454,F2:51,F2:289,FB434 | HAVE | inv 3.02, 3.08, 4.01 | — |  |
| OB-03 | Journeys (role-wise, buddy, 30/60/90 check-ins) | DB HN | F2:68,F2:71,F2:299,F2:300 | HAVE-DEMO | inv 4.03, 4.12, 24.16 | — |  |
| OB-04 | Resignation, notice tracking, exit checklist, clearance | BZ ZN PL ZO HN OD GG | FA78,FA242,FA378,F2:303,F2:462-463 | HAVE | inv 4.05-4.08 | — |  |
| OB-05 | Exit interviews, alumni, knowledge transfer | PL ZO HN MT | FA378,F2:307,F2:308,F2:309 | HAVE-DEMO | inv 4.07, 4.09 | — |  |
| OB-06 | Access and asset revocation on exit | HN ZO | F2:305,FB84 | HAVE | inv 4.08 | — |  |
| OB-07 | Employee-initiated resignation workflow | ZO PL | F2:462,FA378 | HAVE | inv 4.06 | — |  |
| OB-08 | Terminate versus offboard choice with downloadable settlement | ZN | SA§7.6 | PARTLY | inv 4.05; see settlement document row | BUILD NOW | Part of 24cc exit build |
| PF-01 | Goals, OKRs, KPIs, check-ins | BZ ZN PL YM KK GH ZO DB HN OD | FA155,FA295,FA421,FA529,FA640,F2:170,F2:536 | HAVE | inv 12.03 (goals with check-ins, API), 12.04, 12.06 | — |  |
| PF-02 | Appraisal cycles, calibration, manager review | BZ ZN PL YM KK DB HN ZO OD GG MT | FA156,FA295,FA421,F2:178,F2:531 | HAVE-DEMO | inv 12.01-12.02 | — |  |
| PF-03 | 360 feedback, multi-rater | BZ ZN PL YM KK GH DB HN ZO OD GG MT EH | FA156,FA296,FA421,F2:177,F2:368,CT-3.7 | NOT BUILT | inv 12.10 (plan 10 item 2) | LATER | Trigger: performance slice; vendors treat as table stakes; no ruling |
| PF-04 | Nine-box talent matrix | BZ PL DB ZO | FA155,FA421,F2:179,F2:533 | NOT BUILT | inv 12.10 | LATER | With 360 and succession |
| PF-05 | Continuous feedback and recognition notes | DB HN ZO KK GG | F2:176,F2:367,FA648,CT-3.5 | PARTLY | inv 12.07 1-on-1 briefs read recognition notes | LATER | With recognition slice |
| PF-06 | Merit planning, performance-linked pay, increment recommendation | DB ZO PL | F2:181,F2:184,F2:520 | PARTLY | inv 7.20 compensation slider; 12.02 sign-off; link to hikes not found | LATER | Trigger: appraisal cycle used in production; no ruling |
| PF-07 | Warnings and disciplinary record, warning letters | ZN GH MT | SA§7.6,CT-3.6,CT-3.7 | HAVE-DEMO | inv 12.08; letters via 3.04 | BUILD NOW | 24cc: generated from attendance violations (see attendance row) |
| PF-08 | Performance improvement plans | CT-H | CT-H | NOT BUILT | none found | LATER | Trigger: termination-for-performance route built (24cc); no ruling |
| PF-09 | Skills matrix with manager approval | KK | SA§7.9 | HAVE-DEMO | inv 13.02 | — |  |
| LD-01 | Course catalogue, assignments, completion records, certificates | BZ PL KK ZN ZO DB HN GH MT EH | FA160,FA425,FA644,F2:540,F2:374 | PARTLY | inv 13.01 completion records; no content library or LMS (inventory: searched, nothing found) | LATER | Trigger: client wants content hosting; connector (Udemy/Lumofy style) first; no ruling |
| LD-02 | Mandatory and compliance training tracking, certificate expiry | HN DB KK | F2:377,F2:203,FA644 | HAVE-DEMO | inv 13.03, 19.09 regulated-role training register | — |  |
| LD-03 | Individual development plans and career paths | DB HN PL MT | F2:199,F2:370,FA422,CT-3.7 | HAVE-DEMO | inv 2.05 career lattice | — |  |
| LD-04 | AI course authoring from SOPs | HN BZ | F2:374,FA161 | NOT BUILT | none found | DECLINE | Vendor claim; no ruling |
| BN-01 | Allowances as pay elements (housing, transport) | BZ YM PL OD ZO | FA522,FA398,FB485,F2:516 | HAVE | inv 10.03 | — |  |
| BN-02 | Flexible benefits and benefits enrolment | DB YM PL SA OR | F2:145,F2:146,FA522,FB352 | NOT BUILT | inv 10.08 (rules research only) | LATER | Trigger: client has a flex scheme; no ruling |
| BN-03 | Group health insurance admin, cards, claims, dashboards | BZ PL YM MT | FA143,F3:123-126,CT-M | HAVE-DEMO | inv 10.01 cover and cards (record keeping) | ANSWER | 24cc: group insurance not ours (PRO's job) |
| BN-04 | Insurance marketplace and licensed brokerage | BZ | FA144,F3:123 | NOT BUILT | none | DECLINE | 24cc: not ours |
| BN-05 | Telehealth, pharmacy delivery, mental-health, wellness, perks | BZ ZN | FA145,FA146,F3:127-129,FA281 | NOT BUILT | none | DECLINE | 24cc: not ours |
| BN-06 | Housing and staff accommodation, kit and uniform | GH OD | CT-3.6,FB487 | HAVE-DEMO | inv 10.05, 10.06 | — |  |
| BN-07 | Medical claims and schooling assistance | MT | CT-3.7 | NOT BUILT | none found | ANSWER | Treat as allowances or expense claims; explain |
| BN-08 | Gratuity provision view | PL OD | FA395,FB463 | HAVE-DEMO | inv 10.07 | — |  |
| AS-01 | Asset register, assign, recover, return on exit | BZ ZN PL KK GH DB HN | FA58,FA314,FA364,FA439,FA660 | HAVE-DEMO | inv 17.03, 4.08 | — |  |
| AS-02 | IT requests and stock | HN | F2:298 | HAVE-DEMO | inv 17.01-17.02 | — |  |
| AS-03 | Fleet cars, fuel cards, fines | OD | FB487 | HAVE-DEMO | inv 17.04, 6.16, 9.06 | — |  |
| DL-01 | Employee document register with expiry alerts | BZ ZN PL YM KK GH ZO DB OD GG MT EH | FA57,FA228,FA363,FA581,FB79,CT-A | HAVE | inv 3.02, 3.03, 19.06 | — |  |
| DL-02 | Missing mandatory documents per employee | BZ | SA§7.5 | PARTLY | inv 3.02 verification; per-employee missing-list not verified | ANSWER | Check screen before meeting |
| DL-03 | Letters from templates (salary certificate, NOC), request flow | BZ ZN PL YM KK GH ZO DB HN GG MT EH | FA71,FA236,FA372,FA485,F2:449,F2:284,CT-A | HAVE | inv 3.04, 3.06; api/src/letters/starters.ts | — |  |
| DL-04 | Letter template editor with header and footer | ZO | SB§4.12 | HAVE | inv 3.06 | — |  |
| DL-05 | E-signature, internal link signing | BZ ZN GH KK ZO DB HN OD EH | FA236,FA588,FA711,F2:443 | HAVE-DEMO | inv 3.08 (not a qualified e-signature; unverified against UAE rules) | LATER | Trigger: client needs a recognised signature provider; connector |
| DL-06 | Document library with acknowledgement and read receipts | ZO EH | F2:444,CT-3.11 | HAVE | inv 3.01, 3.12 | — |  |
| DL-07 | Verifiable letters with code | none (ours) | none | EXTRA | inv 3.05, 24.x | — |  |
| DL-08 | Bulk document generation | ZO DB | F2:442,FB77 | PARTLY | inv 3.04 per-letter; bulk not verified | ANSWER | Check |
| DL-09 | Document retention policies | HN | F2:285 | PARTLY | inv 3.13, API GET /v1/document-retention | — |  |
| DL-10 | Company handbook and HR forms template pack | ZO | F2:448 | PARTLY | inv 3.12 policies; starters in letters | ANSWER | Explain |
| AN-01 | Standard reports, payroll register, dashboards | BZ ZN PL YM KK GH ZO DB HN OD GG MT | FA183,FA318,FA442,FA548,FA663,F2:676 | HAVE-DEMO | inv 18.01-18.05 | — |  |
| AN-02 | Custom report builder with scheduling and sharing | BZ ZN PL YM KK ZO DB GH HN | FA183,FA318,FA548,FA664,F2:571,F2:332 | PARTLY | inv 18.06-18.07 analysis builder and saved views; scheduling and sharing not built (inv 18.18) | BUILD NOW | Advantage-product G7; client self-service of reports; no ruling |
| AN-03 | Scheduled report delivery by email | BZ KK | FA184,FA664 | NOT BUILT | inv 18.18 | BUILD NOW | With custom report builder; no ruling |
| AN-04 | Embedded BI (Power BI, Zoho Analytics) | DB ZO MT | F2:234,F2:572,CT-3.7 | NOT BUILT | none | LATER | Trigger: client BI tool named |
| AN-05 | Predictive attrition and flight-risk | HN DB GH | F2:403,F2:235,CT-3.6 | NOT BUILT | none (inv 2.07 bus-factor, 4.12 retention prompts nearest) | DECLINE | Vendor claim; no ruling |
| AN-06 | Headcount, turnover, absence, overtime, gratuity liability | BZ KK ZO OD DB HN | FA663,FB427,F2:676,CT-O | HAVE-DEMO | inv 18.04, 18.14 | — |  |
| AN-07 | Statutory report templates (labour, social insurance forms) | OR ZN ZO | FB408,F3:141 | PARTLY | inv 19.08, 19.16; GPSSA forms not built | LATER | Trigger: GPSSA filing source obtained |
| AN-08 | Natural-language report requests | BZ ZN HN DB | FA183,FA338,F2:332,F2:235 | HAVE-DEMO | inv 18.10, 22.02 rule matching, no model | — | Not an AI model; say so |
| AN-09 | Board pack, owner brief, decision log | none (ours) | none | EXTRA | inv 18.05, 18.16, 24.04 | — |  |
| AI-01 | HR assistant answering from policies with citations | BZ ZN KK HN DB ZO GG | FA206,FA685,F2:226,F2:559,CT-O | NOT BUILT | inv 22.07 (plan 17 A1-A5); rule-based finders inv 22.03 exist | LATER | Trigger: assistant slice; governed design; no ruling on general assistant |
| AI-02 | Assistant actions in chat (apply leave, payslip) | KK HN DB ZO | FA686,F2:328,F2:218 | HAVE | inv 24.14 decisions by WhatsApp or email with opt-in; 15.04 | — | Not an AI agent |
| AI-03 | AI payroll anomaly alerts | BZ ZN PL HN OD DB | FA209,FA339,FA397,F2:329,FB520 | HAVE-DEMO | inv 18.08, 22.06 (rule-based) | — | Rule-based; vendors' are claims |
| AI-04 | AI meeting summaries and action items | CT-O | CT-O | NOT BUILT | inv 15.10 | LATER | Ruling: AI meeting assistant later, as a paid extra |
| AI-05 | AI job descriptions, candidate screening | BZ ZN PL KK GH DB HN | FA284,FA418,FA459,F2:153,F2:355 | NOT BUILT | inv 11.09 | LATER | Same trigger as resume parsing; no ruling |
| AI-06 | Connectors to Claude, ChatGPT, MCP server | ZN KK DB HN | FA342,FA685,F2:254 | PARTLY | inv 24.13 OpenAPI and developer guide served; no MCP server | LATER | Trigger: client asks; no ruling |
| AI-07 | AI app builder, no-code studio | BZ DB | FA208,F2:44 | NOT BUILT | none | DECLINE | Vendor feature; no ruling |
| AI-08 | Voice note capture | none (ours) | none | EXTRA | inv 22.05 | — |  |
| IA-01 | Journal export in configurable layout (client-gl) | BZ ZN YM ZO KK OD | FA198,FA267,FA503,FB165 | PARTLY | inv 20.05 settings and preview; GL batch target client-gl in packages/api/src/ledger/gl-batch.ts | BUILD NOW | Generic export first (advantage-product G4) |
| IA-02 | Named accounting connectors (Zoho Books, QuickBooks, Xero, Tally, Wafeq, NetSuite) | BZ ZN KK ZO GH | FA196,FA330,FA676,FB165 | NOT BUILT | inv 20.08 | DECLINE | owner ruling 24ci: accounting is built into the product |
| IA-03 | ERP connectors (SAP, Oracle, Dynamics, Odoo) | BZ ZN GH PL | FA197,FA330,FA452,FA769 | NOT BUILT | inv 20.05 (searched by name: none) | LATER | Trigger: first client's ERP named; accounting products are declined (24ci) |
| IA-04 | Native accounting inside the HR product | OD | FB513 | EXTRA | inv 20.01-20.06, 24bz: one system, no double entry | — | Ours is ahead |
| IA-05 | Open API and webhooks | DB GH KK BZ HN | F2:257,FA678,FA770,CT-O | HAVE | inv 21.06, 24.13 | — |  |
| IA-06 | Teams, Slack, WhatsApp surfaces | ZN KK DB HN ZO PL | FA307,FA653,F2:218,FA431 | PARTLY | inv 15.05 settings; WhatsApp opt-in built; Teams and Slack are settings only | LATER | Trigger: client channel named |
| IA-07 | Enterprise suite breadth (core HCM, compensation, workforce, analytics) | WD SA OR | CT-§4 | NOT BUILT | secondary source only | ANSWER | Positioning: not an enterprise HCM suite; explain |
| BP-01 | Direct bank payment from payroll (host-to-host, bank API) | BZ GH HN | FA121,FA131,FA730 | NOT BUILT | inv 8.06; channel interface with a demo channel is in build per 24bz | LATER | Ruling 24bz: real channel per bank; trigger: client's bank known and template or API details obtained |
| BP-02 | Payment status tracking and fund confirmation | BZ | FA132 | PARTLY | inv 8.09, 8.05 (person-entered results) | LATER | Ships with the bank channel |
| BP-03 | Exchange-house payroll (Lulu, Al Ansari) | BZ ZN ZO | FA122,F2:641 | PARTLY | inv 8.07 label only | LATER | Trigger: client pays via an exchange house; per-house layout |
| BP-04 | Salary cards and unbanked staff | BZ ZN | FA122,FA273 | NOT BUILT | inv 8.08 | DECLINE | No ruling; card issuers are bank products (own recommendation) |
| BP-05 | Bank reconciliation with statement import | ZO KK | F2:683,FA623 | HAVE-DEMO | inv 8.10, 20.07 | — |  |
| BP-06 | Supplier payment batches | BZ | FA138 | HAVE | inv 8.11 | — |  |
| BP-07 | International payments, multi-currency accounts | BZ OR | FA131,FB394 | NOT BUILT | none | DECLINE | 24cc multi-currency later only if asked; payments not our product |
| BP-08 | Payee bank-detail change control | none (ours) | none | EXTRA | inv 8.13 | — |  |
| MB-01 | Native mobile app for employees and managers | BZ ZN PL YM KK GH ZO DB HN OD MT EH GG | FA140,FA252,FA386,FB92,F2:123,CT-§7 | NOT BUILT | inv 23.07; web has phone layouts and phone clock page | LATER | Ruling: mobile app later; trigger: after pay run runs on real data and client asks |
| MB-02 | Push notifications and mobile payslips | YM KK ZO | FA493,FA506,F2:634 | PARTLY | inv 15.04 notifications (in-app, email, WhatsApp) | LATER | With mobile app |
| MB-03 | Mobile approvals via WhatsApp or email | DB HN ZO | F2:186,F2:94,F2:634 | HAVE | inv 24.14 | — |  |
| SC-01 | Role-based access, custom roles, field-level security | BZ ZN PL YM KK GH ZO DB HN OD GG | FA201,FA333,FA456,FA560,FA681,F2:268 | HAVE | inv 21.01-21.02 | — |  |
| SC-02 | SSO (Google, Microsoft, Okta, Azure AD) | BZ YM KK DB GG | FA202,FA560,FA681,F2:257 | HAVE | inv 21.03 (OIDC) | — | Named providers not verified |
| SC-03 | Multi-factor authentication | BZ YM GG | FA56,FA560,CT-3.5 | HAVE | inv 21.04 | — |  |
| SC-04 | Audit trail with version comparison | BZ ZN PL KK GH ZO DB HN OR GG | FA203,FA333,FA773,F2:605,F2:120 | HAVE | inv 21.05, 24.08 (hash-chained, verify) | — | Ours is ahead on tamper evidence |
| SC-05 | Data residency option, local hosting | BZ KK ZO | FA203,FA773 | PARTLY | inv 21.09 setting only | ANSWER | Trust doc G03; not a feature gap |
| SC-06 | Self-hosted or on-premise deployment | EH GH | CT-3.11,CT-3.6 | NOT BUILT | none found | ANSWER | Trust doc G11: bank-hosted model is design intent |
| SC-07 | Separation of duties and two-person controls | DB HN KK | F2:108,F2:331,SA§7.7 | EXTRA | inv 24.03, 24.04, 16.05 | — | Ours is ahead |
| SC-08 | Staff personal-data erasure | none (ours) | none | NOT BUILT | inv 3.13 partly: registers and retention, no erasure | DECLINE | Ruling: no staff data erasure (records are legal evidence) |
| AR-01 | Arabic and English with right-to-left | BZ ZN PL YM GH ZO MT EH | FA152,FA408,F2:608,CT-3.11 | HAVE-DEMO | inv 23.03; 24bz: visible option in the top bar; Arabic text marked advisor-checked, not natively reviewed | LATER | Ruling: Arabic sweep after UI is frozen |
| AR-02 | Bilingual payslips and salary letters | ZO ZN BZ | F2:609,FA113,FA237 | PARTLY | engine/src/explain/payroll-catalog.ts has Arabic lines (:77); letters have Arabic starters (inv 3.04) | LATER | Same sweep |
| AR-03 | Multiple languages beyond Arabic | DB HN | F2:40,F2:294 | NOT BUILT | none | DECLINE | Not asked; no ruling |
| UC-01 | Emiratisation targets and ratio reports | KK DB HN SA | FA669,FB254,FB570 | HAVE | inv 19.01-19.02 (vendor claims for KK, DB, HN) | — |  |
| UC-02 | GPSSA pension contributions for nationals | ZO DB OR KK PL GG | FB128,FB252,FB405,FA670,FA447,F2:653 | PARTLY | inv 10.04, 19.08; engine/src/payroll/gpssa.ts; unpaid-leave reduction and late additions not computed | BUILD NOW | Finish after primary source and advisor sign-off (advantage-product G3 is stale on this) |
| UC-03 | Other UAE schemes: ADRBPF, SSSF, other emirate funds | OR GG ZO | FB405,F2:653,CT-3.5 | NOT BUILT | no match in repo | LATER | Trigger: client with staff under those schemes; in scope (UAE) |
| UC-04 | Social security of GCC nationals employed in the UAE | ZO OR | F2:653,FB406 | NOT BUILT | no match in repo | LATER | Trigger: client with GCC-national staff; sourced rules first |
| UC-05 | MOHRE portal filing, labour card, work permit transactions | BZ PL KK | FA188,FA192,FA446 | PARTLY | inv 19.04 PRO cases (record of PRO work), 19.06 expiry feeds; no portal integration | ANSWER | 24cc: PRO's job; we hold the record |
| UC-06 | Visa and residence tracking, visa application tracker | BZ KK PL GH YM | FA79,FA189,FA581,FA705 | HAVE-DEMO | inv 19.03, 19.06 | — |  |
| UC-07 | PRO services offering | BZ | FA192 | PARTLY | inv 19.04 PRO cases and sharing with the PRO | ANSWER | PRO's job (24cc) |
| UC-08 | Notice-period enforcement, labour-law updates process | BZ DB GH | FA190,F2:43,FA765 | PARTLY | inv 19.17, 19.11 labour-law watch, 21.11 rule packs with sources | ANSWER | Explain rule packs with sources; no compliance guarantee (24bz) |
| UC-09 | VAT 201 and corporate tax | OD | FB514 | PARTLY | inv 19.16 engine only | LATER | Trigger: finance module in client scope |
| UC-10 | Free calculators (gratuity, Emiratisation) | ZN PL | F3:177,FA464 | HAVE | inv 7.18 what-if, 19.02 | — |  |
| UC-11 | Safety incidents, regulated licences | none (ours) | none | EXTRA | inv 19.09, 19.10 | — |  |
| SE-01 | Employee self-service portal (profile, payslips, requests) | BZ ZN PL YM KK GH ZO DB OD GG MT EH | FA70,FA237,FA373,FA506,FB70,CT-K | HAVE | inv 1.16, 7.02 | — |  |
| SE-02 | Company news feed, announcements, intranet | BZ ZN PL KK ZO DB EH GG | FA62,FA169,FA653,FB146,F2:556,CT-J | PARTLY | inv 15.03 announcements built; 15.07 intranet not built | LATER | Trigger: plan 17 N1; no ruling |
| SE-03 | Surveys, pulse, eNPS, survey builder | BZ PL YM KK ZO DB HN GG MT | FA164,FA428,FA536,F2:206,F2:548,F2:383 | PARTLY | inv 14.01 closed survey results, 14.02 weekly pulse; inv 14.06 eNPS and builder not built | LATER | Trigger: engagement slice (plan 10 item 10); no ruling |
| SE-04 | Peer recognition, rewards, kudos wall | PL KK DB ZO GG EH | FA428,FA648,F2:212,F2:553 | NOT BUILT | inv 14.05 | LATER | Trigger: plan 10 item 11; no ruling |
| SE-05 | Team chat, channels, video calls | ZO DB EH | F2:557,F2:218,CT-3.11 | HAVE-DEMO | inv 15.01 messages; 15.08 video, 15.09 channels not built | DECLINE | Teams and Slack exist; no ruling (own recommendation) |
| SE-06 | Birthdays and anniversaries | YM KK | FA478,FA649 | HAVE-DEMO | inv 14.07 | — |  |
| SE-07 | Concerns line and grievances | none (ours) | CT-J | HAVE-DEMO | inv 14.03 | — |  |
| SE-08 | Wellbeing, fitness challenges | BZ PL | FA146,FA428,F3:128 | NOT BUILT | none | DECLINE | 24cc: not ours; no ruling for fitness challenges |
| AD-01 | HR helpdesk with SLA, knowledge base | BZ ZN PL KK ZO DB HN GG | FA174,FA311,FA436,FA656,F2:222,F2:562 | HAVE-DEMO | inv 16.01, 16.09; SLA tiers not verified | — |  |
| AD-02 | Approval chains, override, unified approvals inbox | BZ ZN PL YM KK ZO DB HN | FA87,FA311,FA542,F2:395,SA§7.7 | HAVE | inv 9.04, 16.04-16.06 | — |  |
| AD-03 | Workflow builder, event-driven rules, webhooks | BZ YM PL GH KK ZO DB | FA176,FA542,FA755,F2:565,F2:186 | NOT BUILT | inv 16.08 | LATER | Trigger: client request beyond sign-off configuration; workflow simulator is a DB item; no ruling |
| AD-04 | Tasks with comments and checklists | BZ ZN ZO DB | FA175,FA312,F2:565 | HAVE | inv 16.07 | — |  |
| AD-05 | Rule packs, tenant packs, signed config versions | none (ours) | none | EXTRA | inv 21.11-21.12, 24.05, 24.10 | — | Ours is ahead |
| AD-06 | Data migration service and import tools | GH DB ZO | FA779,F2:63,FB68 | PARTLY | inv 1.18 | BUILD NOW | Same as import commit row |
| AD-07 | Country compliance guide library, recipes, studio | DB | SB§4.11,F2:41 | NOT BUILT | none | DECLINE | Multi-country concept; not UAE-focused; no ruling |
| OS-01 | Indian statutory (PF, ESI, PT, TDS, Form 16, LWF) | KK DB | FA615,F2:62,SA§7 | OOS | not UAE-relevant | DECLINE | Not relevant to UAE |
| OS-02 | KSA portals and rules (Mudad, Muqeem, GOSI KSA, Nitaqat, Saudization, Ejari, Tameeni, SAB) | BZ ZN PL | FA61,FA130,FA274,FA323-324,FA345,FA464 | OOS | not UAE-relevant | DECLINE | KSA expansion would reopen this |
| OS-03 | Other-country payroll engines (Egypt, Jordan, Iraq, Kuwait, Qatar, Oman, Bahrain, Philippines) | ZN PL ZO DB HN GG | FA258,FA399,F2:122,F2:671,CT-3.5 | OOS | not UAE-relevant | DECLINE | Multi-country payroll is not our product; GCC expansion is a business decision |
| OS-04 | US forms (W-4, I-9, EEO) and Egypt gross-up | ZO ZN | F2:457,F2:574,FA266 | OOS | not UAE-relevant | DECLINE | Not relevant |
| OS-05 | Digital signage, office screens (ZenTV) | ZN | FA346 | OOS | title only; not an HR feature for our clients | DECLINE | Title-only evidence |
