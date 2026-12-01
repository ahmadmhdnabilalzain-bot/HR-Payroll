# BUILD LEDGER

**Rows marked * in the client PDF are the build list.** Every row below is a capability the client PDF (`pdf/MubinFlow-vs-Keka.pdf`) shows with a tick and an asterisk: delivered in the system the bank receives at handover, not shown in the demonstration link today. Counts and priorities are for the owner’s planning only; they never appear in the PDF.

## Summary

| Status | Rows |
|---|---|
| live (in the stage-1 demonstration) | 226 |
| handover (built in the repository, not in the demonstration) | 13 |
| planned (not built yet; to build) | 35 |
| not applicable in the UAE (India-only Keka items, listed at the end) | 4 groups |

## The ten highest-priority planned items

| # | Capability | Priority | Size | Suggested module | Why a UAE bank wants it |
|---|---|---|---|---|---|
| 1 | IP address allow-list | P1 | S | auth, setup | Common bank control |
| 2 | Live biometric reader sync | P1 | M | packages/time-client | Branches use biometric readers; device register exists, live sync does not |
| 3 | Live job boards (LinkedIn, Bayt, GulfTalent, Indeed) | P1 | M | postings | The bank's postings must reach candidates; today the board is a demonstration board |
| 4 | Microsoft 365 and Google directory sync | P1 | M | setup/access | Joiner and leaver sync with Azure AD or Google |
| 5 | Pension contributions in the pay run | P1 | M | packages/engine pension | Mandatory for UAE nationals; page shows sourced values only today |
| 6 | Performance improvement plans | P1 | M | people/appraisal | Keka core; HR at a bank asks for it |
| 7 | Pre-boarding before day one | P1 | M | people/moves, docs | Offers accepted need papers collected before joining; Keka core |
| 8 | Accounting connectors (QuickBooks, Zoho, Xero, NetSuite, SAP, Dynamics) | P1 | L | setup/erp, ledger export | Keka lists many; MubinFlow exports a journal file today |
| 9 | Continuous feedback | P2 | S | people/appraisal | Keka core; managers expect it beside reviews |
| 10 | Custom hiring stages | P2 | S | recruiting | Keka Hire item |

## How to work from this file with no memory of the project

- **Repository:** `ahmadmhdnabilalzain-bot/hr-payroll` (moved to `MubinFlow`), branch `claude/deal-kit-stage1`. The web app is `apps/web` (hash-routed React, Vite); modules live in `apps/web/src/<module>/module.ts`; the server in `packages/api`; rules and sums in `packages/engine`; the demo company in `packages/demo-data`. Inventory of what exists: `docs/catalogue/mubinflow-baseline.md`, `docs/catalogue/erp-port-inventory-*.md`, `docs/verification/2026-11-29-feature-gap-table.md`.
- **The data file** is `docs/sales/pdf-src/features.json`: one record per capability (`id`, `area`, `name`, `desc`, `mubinflow_status`, `evidence` route, `keka_status`, `keka_sources`, `priority`, `size`, `module`, `why`).
- **To flip a row:** build the feature and make it open in the demonstration, set `evidence` to the address that shows it and set `mubinflow_status` to `live` (the asterisk then disappears from the PDF). If it is built but not in the demonstration, set `handover`.
- **To rebuild:** `python3 docs/sales/pdf-src/build_vs.py`, then render `docs/sales/pdf-src/vs.html` to `docs/sales/pdf/MubinFlow-vs-Keka.pdf` with Chromium (A4, backgrounds on, no margins). The script also rewrites `docs/sales/keka-matrix-final.md` and this file.
- **Rules for the PDF:** UAE only; British spelling; never the word that sign-off replaces (use sign off, book, decline); no prices, dates or durations; no compliance, certification or acceptance claims; no counts of capabilities in the PDF; no “coming soon”, “planned” or “roadmap” wording; the Keka column must stay true to Keka’s public pages (sources in `keka-matrix-final.md`).
- **Important:** the client sees a tick and an asterisk for every row below. Build each row, or take it out of the PDF, before the PDF goes to the client.

## Depends on third parties, not only on building

The owner decides which of these to keep. Each needs an agreement, an account or a public interface outside our control.

| Item | Rows | What it depends on |
|---|---|---|
| Job boards | Live job boards (LinkedIn, Bayt, GulfTalent, Indeed) | Each board’s partner terms and posting interface |
| UAE Pass | UAE Pass sign-in | Registration with the UAE Pass service |
| Biometric readers | Live biometric reader sync | The reader vendors’ interfaces and the bank’s devices |
| Accounting connectors | Accounting connectors; journal export | Each vendor’s API and partner terms |
| Government portals | MOHRE and other government connections, where public interfaces exist | Availability of a public interface and access rights |
| SMS and WhatsApp | WhatsApp and SMS notices | A messaging provider account and template approval by the provider |
| Bank agreements | Direct bank payment; bank statement formats | Agreements and technical onboarding with each bank |
| E-invoicing | E-invoicing provider exchange | An accredited service provider |
| Background checks and signatures | Background verification link; digital signature providers | Provider contracts and interfaces |
| Identity and chat | Microsoft 365 and Google directory sync; single sign-on; Slack and Teams | The bank’s directory and chat tenancy |

## HR core and records

| Capability | Status | Priority | Size | Suggested module | Why a UAE bank wants it | Keka source | How to start |
|---|---|---|---|---|---|---|---|
| Benefits and perks tracking: Benefits and perks recorded per person with their cost | planned | P2 | M | people (pay elements) | Staff benefits beyond pay need one record for cost and entitlement | [Creating and Managing Benefits in Keka](https://help.keka.com/hc/en-us/articles/39946714551569) | Read `people (pay elements)` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Core values: Company values that reviews and recognition refer to | planned | P3 | S | people/appraisal | Ties recognition and reviews to the bank's own values | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `people/appraisal` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Pre-boarding before day one: A new joiner submits documents and signs before the start date | planned | P1 | M | people/moves, docs | Offers accepted need papers collected before joining; Keka core | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) | Read `people/moves, docs` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Polls: A one-question poll to a chosen group | planned | P3 | S | engage | Quick staff sentiment; Keka includes it | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) | Read `engage` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Continuous feedback: Ongoing feedback between colleagues outside review cycles | planned | P2 | S | people/appraisal | Keka core; managers expect it beside reviews | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `people/appraisal` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |

## Payroll and the salary file

| Capability | Status | Priority | Size | Suggested module | Why a UAE bank wants it | Keka source | How to start |
|---|---|---|---|---|---|---|---|
| Pension contributions in the pay run: UAE nationals' pension worked out and shown in the pay run | planned | P1 | M | packages/engine pension | Mandatory for UAE nationals; page shows sourced values only today | [Understanding Social Insurance Contributions for GCC Countries](https://help.keka.com/hc/en-us/articles/39946695342353) | Read `packages/engine pension` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| DIFC savings scheme (DEWS): Employer contributions for DIFC staff, with a statement | handover | P2 | M | pension | DIFC entities; statement report exists | [Managing DEWS Contributions in Keka (DIFC Free Zone)](https://help.keka.com/hc/en-us/articles/39946838915345) | Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild. |
| Bonus pool drafts: A bonus pool split across people, drafted before it is paid | handover | P2 | S | seed data for the demonstration | Built; the screen opens without demonstration data. Add seed data so it opens filled | not in Keka | Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild. |
| Remittance split: Part of a salary paid to a family account abroad | handover | P2 | S | seed data for the demonstration | Built; the screen opens without demonstration data. Add seed data so it opens filled | not in Keka | Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild. |
| Direct bank payment: Salary paid through the bank's own channel, not only a file | planned | P3 | L | bankchan | Today the bank uploads the file; direct payment needs bank agreements | not in Keka | Read `bankchan` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |

## Time, shifts and leave

| Capability | Status | Priority | Size | Suggested module | Why a UAE bank wants it | Keka source | How to start |
|---|---|---|---|---|---|---|---|
| Gamified attendance: Streaks and badges for on-time attendance | planned | P3 | S | clock | Keka Foundation item; engagement tool | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) | Read `clock` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Geo-fenced clock-in: Clock-in accepted only inside a set area | handover | P1 | S | clock (time-client geofence) | Branch staff punching from a phone must be on site | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild. |
| Continuous location punching: Location recorded through the day for field staff | planned | P3 | M | clock | Field staff; privacy review needed | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `clock` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Live biometric reader sync: Punches pulled from the bank's own biometric readers | planned | P1 | M | packages/time-client | Branches use biometric readers; device register exists, live sync does not | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `packages/time-client` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Automatic distance calculation: Mileage claims priced from the distance travelled | planned | P3 | S | exppolicy | Keka add-on | [Configuring Distance Calculation for Fuel Reimbursement in Keka](https://help.keka.com/hc/en-us/articles/39946807735441) | Read `exppolicy` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |

## Hiring and talent acquisition

| Capability | Status | Priority | Size | Suggested module | Why a UAE bank wants it | Keka source | How to start |
|---|---|---|---|---|---|---|---|
| Internal job board: Open positions shown to current staff first | planned | P2 | S | postings | Keka Hire item; supports internal moves | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `postings` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Live job boards (LinkedIn, Bayt, GulfTalent, Indeed): Postings published to the boards UAE candidates use | planned | P1 | M | postings | The bank's postings must reach candidates; today the board is a demonstration board | [Keka Hire integration with Indeed](https://help.keka.com/hc/en-us/articles/39946792320401) | Read `postings` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Custom hiring stages: Stages and their order set per role | planned | P2 | S | recruiting | Keka Hire item | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `recruiting` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Candidate portal: Candidates see their status and upload papers | planned | P2 | M | careers | Keka Hire item | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `careers` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Video interviews: Interviews held by video from the interview slot | planned | P2 | M | recruiting | Zoom, Meet and Teams links; Keka Hire item | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `recruiting` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Candidate tags: Tags on candidates to group and search | planned | P3 | S | recruiting | Keka Hire item | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `recruiting` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |

## Learning and engagement

| Capability | Status | Priority | Size | Suggested module | Why a UAE bank wants it | Keka source | How to start |
|---|---|---|---|---|---|---|---|
| Rewards and recognition points: Points and rewards that follow public praise | planned | P3 | M | engage | Keka add-on; low demand from banks | [Integrate Xoxoday with Keka to Power Employee Rewards](https://help.keka.com/hc/en-us/articles/39946805531793) | Read `engage` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |

## Performance and talent

| Capability | Status | Priority | Size | Suggested module | Why a UAE bank wants it | Keka source | How to start |
|---|---|---|---|---|---|---|---|
| Succession planning: Ready-now and ready-later successors for key seats | handover | P2 | S | seed data for the demonstration | Built; the screen opens without demonstration data. Add seed data so it opens filled | [Use Calibration in Keka for Fair Reviews: Bell Curve, 9-Box Grid & New Comparison Tools](https://help.keka.com/hc/en-us/articles/39946630148625) | Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild. |
| Talent pools: Groups of high-potential people, with a report | handover | P2 | S | seed data for the demonstration | Built; the screen opens without demonstration data. Add seed data so it opens filled | not in Keka | Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild. |
| Performance improvement plans: A plan with goals, reviews and sign-off for a struggling employee | planned | P1 | M | people/appraisal | Keka core; HR at a bank asks for it | [Navigating the Performance Improvement Plan (PIP) Module in Keka HR](https://help.keka.com/hc/en-us/articles/39946630129297) | Read `people/appraisal` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Development plans: A plan per person from the review outcome | handover | P2 | S | people/appraisal | Words exist in the review module; not shown in the demonstration | [Calibrate Employee Ratings with Filters and Bell Curve Comparison](https://help.keka.com/hc/en-us/articles/42763026772497) | Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild. |
| Competency framework: Competencies by role with levels | planned | P2 | M | people/talent | Keka core; ties skills to reviews | [Managing competencies for your employees](https://help.keka.com/hc/en-us/articles/39946787367313) | Read `people/talent` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |

## Finance and bookkeeping

| Capability | Status | Priority | Size | Suggested module | Why a UAE bank wants it | Keka source | How to start |
|---|---|---|---|---|---|---|---|
| Recurring journals: Journals that repeat each month, from a template | handover | P2 | S | seed data for the demonstration | Built; the screen opens without demonstration data. Add seed data so it opens filled | not in Keka | Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild. |

## Reports, insights and intelligence

| Capability | Status | Priority | Size | Suggested module | Why a UAE bank wants it | Keka source | How to start |
|---|---|---|---|---|---|---|---|
| Reports by SFTP: Reports delivered to the bank's own file server | planned | P2 | S | schedule | Keka describes it; banks often receive files by SFTP | [Payroll Run Reports – FAQs](https://help.keka.com/hc/en-us/articles/52741852769297) | Read `schedule` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |

## Controls and audit

| Capability | Status | Priority | Size | Suggested module | Why a UAE bank wants it | Keka source | How to start |
|---|---|---|---|---|---|---|---|
| Single sign-on: Staff sign in through the bank's identity provider | handover | P1 | M | packages/api auth | Banks expect single sign-on; the server supports it, the web app does not show it | [Set Up Microsoft Active Directory SSO (OIDC) with Keka](https://help.keka.com/hc/en-us/articles/41086865947025) | Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild. |
| Sign in with a mobile code: A one-time code sent to a phone at sign-in | planned | P2 | S | auth | Keka Strength item | [Keka pricing page (UAE)](https://www.keka.com/ae/pricing) | Read `auth` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| IP address allow-list: Access limited to the bank's own networks | planned | P1 | S | auth, setup | Common bank control | [Keka help centre: IP restrictions (research matrix B)](https://help.keka.com/hc/en-us/search?query=IP+restriction) | Read `auth, setup` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Support access granted by the bank: The vendor's support staff see data only when the bank grants it | planned | P2 | S | setup/access | Keka describes it; banks ask who at the vendor can see data | [Keka MCP Connector](https://help.keka.com/hc/en-us/articles/52711896556433) | Read `setup/access` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |

## Platform

| Capability | Status | Priority | Size | Suggested module | Why a UAE bank wants it | Keka source | How to start |
|---|---|---|---|---|---|---|---|
| Group view across entities: Several legal entities in one place, with their own currencies | handover | P2 | S | entities | Group view exists but is off by default; turn on and demonstrate | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild. |
| Mobile app for staff: Today, leave, payslips, sign-offs and tasks on a phone | handover | P1 | M | apps/mobile (Expo; built and tested) | Staff expect a phone app; builds exist, store release not done | [View Upcoming Shifts on the Keka Mobile App](https://help.keka.com/hc/en-us/articles/51167859284881) | Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild. |

## Add-ons and integrations

| Capability | Status | Priority | Size | Suggested module | Why a UAE bank wants it | Keka source | How to start |
|---|---|---|---|---|---|---|---|
| Webhooks: Events sent to the bank's own systems | handover | P2 | S | packages/api | Server support exists; not in the demonstration | [Frequently Asked Questions – Keka API Usage and Integration](https://help.keka.com/hc/en-us/articles/39946809363985) | Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild. |
| Notices by e-mail and chat: Notices sent to staff by e-mail or a chat channel | handover | P2 | S | packages/api channels | Server sending exists; the demonstration uses a demo mailbox | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Built already: add it to the demonstration (route and seed data), set `evidence`, set `live`, rebuild. |
| Accounting connectors (QuickBooks, Zoho, Xero, NetSuite, SAP, Dynamics): Payroll journals sent straight to the bank's accounting system | planned | P1 | L | setup/erp, ledger export | Keka lists many; MubinFlow exports a journal file today | [NetSuite integration with keka](https://help.keka.com/hc/en-us/articles/51331011731217) | Read `setup/erp, ledger export` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Microsoft 365 and Google directory sync: People and groups kept in step with the bank's directory | planned | P1 | M | setup/access | Joiner and leaver sync with Azure AD or Google | [Set Up Microsoft Active Directory SSO (OIDC) with Keka](https://help.keka.com/hc/en-us/articles/41086865947025) | Read `setup/access` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Background verification provider link: A check ordered from a provider and its result stored | planned | P2 | M | talent-verify | Keka integrates a provider; we track cases only | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `talent-verify` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Digital signature providers: Documents signed through a recognised signature service | planned | P2 | M | esign | Keka lists integrations; ours is built-in signing | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `esign` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| UAE Pass sign-in: Staff sign in with UAE Pass | planned | P2 | M | auth | UAE-specific; banks ask about it | not in Keka | Read `auth` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| WhatsApp and SMS notices: Notices sent by WhatsApp or SMS | planned | P2 | M | messaging-channel | Channel exists as a demonstration port only | not in Keka | Read `messaging-channel` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Slack and Microsoft Teams notices: Notices and sign-offs posted to chat | planned | P2 | S | messaging-channel | Keka add-on | [How to integrate slack notification ?](https://help.keka.com/hc/en-us/articles/39946738383249) | Read `messaging-channel` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| E-invoicing provider exchange: Invoices exchanged through an accredited provider | planned | P2 | L | einvoice | Readiness checks exist; exchange needs an accredited provider | not in Keka | Read `einvoice` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Project management: Projects, tasks and resource planning | planned | P3 | L | billing | Keka PSA; low priority for a bank | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `billing` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Revenue forecasting: Revenue forecast from the sales pipeline and projects | planned | P3 | M | crm | Keka PSA item | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `crm` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |
| Salesforce and Jira connectors: Opportunities and issues synchronised | planned | P3 | M | connectors | Keka PSA integrations | [Keka pricing page (India), modified 7 Aug 2026](https://www.keka.com/pricing) | Read `connectors` and the nearest existing module in `apps/web/src`; add the screen and route; set `evidence` in features.json to the route; set `mubinflow_status` to `live`; rebuild. |

## Not applicable in the UAE (Keka items left out of the PDF)

| Keka item | Reason |
|---|---|
| Statutory compliance for PF (provident fund) | India-only statute |
| Statutory compliance for ESI (employees’ state insurance) | India-only statute |
| Statutory compliance for LWF (labour welfare fund) and professional tax | India-only statute |
| Statutory compliance for TDS; employee tax management (declarations, proofs, Form 16, 24Q) and any GST items | India-only tax regime |

