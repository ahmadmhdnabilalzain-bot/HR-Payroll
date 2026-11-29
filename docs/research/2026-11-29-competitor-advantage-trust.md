# Competitor advantage: technical trust and procurement (UAE only)

Date: 2026-11-29. Lens: what a bank's IT, information-security, procurement and
risk teams check before choosing an HR and payroll vendor. Another agent covers
product capability and daily use.

Rated against: MubinFlow as it is on branch `claude/affectionate-carson-0qoxdu`
at `ba2eee4a`, delivered as a tailored deployment per client (LEDGER 24m, 24an:
each client chooses its own host and region; possibly one private repository per
client). That model is design intent. No client has run it. Where a row changes
if the bank hosts the system itself, the row says so.

## How to read the evidence

Source tiers: T1 = primary (regulator text, vendor legal terms such as a DPA,
vendor product page); T2 = reputable secondary (trade press,
regulator-adjacent); T3 = review site, aggregator, blog, social post. Every
vendor trust page is also MARKETING unless it is a contract text. Read mode:
FULL = whole page read; EXTRACT = a page-reading tool returned quoted passages
(an extractor, not my own full read), so the quote is as the tool gave it;
SNIPPET = search-result excerpt only, page not opened. SNIPPET items are never
used as load-bearing facts. Retrieved: 2026-11-29 for every web source unless
stated.

Our state labels, exactly four: "built and tested" (code plus a named test file
on this branch, written by us; the repo's own reports say it passed; I did not
re-run it); "built, not independently verified" (code exists, no outside check,
or tested only in part); "described only"
(words in a document, no code or no run); "missing" (nothing found).

"Independent" means a party outside the project. Every review of our code so far
was done by AI agents inside the project. None of it is independent.

Weights are my judgement, not a rule from a source: BLOCKER = a normal
vendor-risk process stops here; STRONG = scored down hard, can be traded against
price or tailoring; MINOR = noted.

## Source key

- [S1] Bayzat security page. T1 marketing. FULL.
  https://www.bayzat.com/security
- [S2] Keka security page (US site, page dated 2026-11-23). T1 marketing. FULL.
  https://www.keka.com/us/security
- [S3] Keka Data Processing Addendum, last updated 2026-01-28. T1 contract text.
  FULL.
  https://www.keka.com/us/data-protection-addendum
- [S4] Keka UAE payroll page and WPS compliance page. T1 marketing. EXTRACT.
  https://www.keka.com/ae/payroll-software and
  https://www.keka.com/ae/payroll-compliance
- [S5] HONO security page. T1 marketing. FULL.
  https://www.hono.ai/security
- [S6] Darwinbox security and architecture page. T1 marketing. EXTRACT.
  https://darwinbox.com/en-us/company/security-and-architecture
- [S7] gulfHR home page. T1 marketing. EXTRACT. https://gulfhr.ae/
- [S8] ZenHR blog post of 2026-02-22. T3 vendor blog (marketing). EXTRACT.
  https://blog.zenhr.com/en/what-is-zenhr-the-most-secure-fully-localized-hr-software-in-mena
- [S9] CBUAE Outsourcing Regulation for Banks. T1 regulator. EXTRACT.
  https://rulebook.centralbank.ae/en/rulebook/outsourcing-regulation-banks
- [S10] Repo note `docs/research/2026-11-29-uae-intelligence-rules.md` section
  15.2 (insurer outsourcing rules, read from the CBUAE rulebook by an earlier
  agent). Repo secondary. I did not re-read the insurer regulation at source. I
  did re-read the bank regulation's definitions
  (section 6) and they add an open question to this note: see G03.
- [S11] Fintech Times, 2025-01-24, First Abu Dhabi Bank and Oracle Fusion Cloud
  HCM. T2. EXTRACT.
  https://thefintechtimes.com/first-abu-dhabi-bank-opts-for-oracle-cloud-software-to-optimise-human-resources/
- [S12] Bayzat LinkedIn post announcing ISO 27001 and SOC 2 Type II. T3. EXTRACT
  (text only; the post date is not shown in what I read, see limits).
  https://www.linkedin.com/posts/bayzat_iso27001-soc2-securehr-activity-7349369647416143872-zONZ
- [S13] Baxtel, Zoho opens two UAE data centres, dated "January 15, 2026" on the
  page. T2 trade site. EXTRACT.
  https://baxtel.com/news/zoho-corp-launches-two-data-center-regions-in-uae
- [S14] Tracxn and Keka "about" page (funding, staff). T3 aggregator and T1
  marketing. Page text returned by a search call.
  https://tracxn.com/d/companies/keka/__kfsoU6iIgnn0sudJ0efudEOKpFSwlnpka_8ZNQjTHfA
- [S15] Zoho status page, 7-day uptime table, read 2026-11-29. T1. Page text
  returned by a search call. https://zohostatus.com/
- Further sources added in section 6 (top-up reads).

Prior repo research (`docs/research/2026-11-25-competitor-analysis.md`) is
another agent's read; I cite it by file, not by its URLs.

## 1. Direct answer

Yes. There is not one reason; there are eighteen rows below, and for a bank's
first-pass vendor review the competitors lead us on most of them today. The
decisive ones are not about features:

(a) Most vendors I read state ISO 27001 and/or SOC 2 Type II and several state
third-party penetration tests (vendor statements; no certificate or report was
seen). We have neither.

(b) Keka and Zoho name or offer UAE hosting and Keka publishes uptime, recovery
and breach-notice terms in a DPA. We have no chosen UAE host, no SLA, no status
page, no DPA and no recovery targets. CBUAE Art 6.1, read at source, may require
a bank's payroll records to stay in the UAE if the bank counts them as part of
its "Master System of Record".

(c) First Abu Dhabi Bank is reported to be implementing Oracle HCM and payroll,
so a bank reference exists for a big vendor and not for us.

(d) The vendors are companies with staff, support teams and mobile apps. We are
one founder with AI agents, no support desk, no mobile app, a web demo not yet
connected to the API, and a ruling (24am) that no human reviews a change.

Against that we are equal or ahead on how tenants are isolated in the database,
second-person and fresh-second-factor control of pay actions, tamper-evident
audit, field encryption, masking, a bank's ability to hold and inspect its own
code and data, and tailoring. Those are real but unproven to a buyer, because no
outsider has checked them.

Closable before a first paying bank: the paper (DPA, sub-processor list, breach
terms, recovery targets, SLA draft, questionnaire answers), the engineering gaps
(UAE host, TLS, KMS, backup encryption, edge limits, CI scans) and a third-party
penetration test. Not closable in that time: a SOC 2 Type II report
(it covers a period of operation by its own definition), a track record,
references, funding or company size, and probably an ISO 27001 certificate.
Whether a bank accepts a bank-hosted, bank-audited deployment in place of those
certificates is the bank's call and is untested.

Top five by weight (BLOCKER rows): G01 attestation, G02 penetration test, G04
contract paper, G08 company standing, G10 a running, wired product. G03 (UAE
hosting) is a sixth that becomes a blocker on the Art 6.1 reading above.

## 2. Gap table: where at least one UAE competitor is ahead today

Index first (80 columns), then one detail block per row. "Close before bank" is
Y (yes), P (partly), N (no).

| ID  | Criterion                         | Lead      | Weight  | Close |
|-----|-----------------------------------|-----------|---------|-------|
| G01 | Independent attestation           | most      | BLOCKER | P     |
| G02 | Third-party penetration test      | 5 vendors | BLOCKER | Y     |
| G03 | UAE hosting, stated and offered   | Keka,Zoho | STRONG* | Y     |
| G04 | Contract paper (DPA, subproc.)    | Keka      | BLOCKER | Y     |
| G05 | Uptime commitment, status page    | Keka,Zoho | STRONG  | P     |
| G06 | Recovery targets, DR, backups     | Keka      | STRONG  | Y     |
| G07 | Support organisation              | Keka,gHR  | STRONG  | P     |
| G08 | Company size, funding, age        | all       | BLOCKER | N     |
| G09 | Bank and finance references       | Oracle    | STRONG  | N     |
| G10 | Product runs as a real service    | all       | BLOCKER | P     |
| G11 | Bank-grade deployment controls    | Keka,HONO | STRONG  | Y     |
| G12 | Change control, people, key person| Keka      | STRONG  | P     |
| G13 | Enterprise sign-on breadth        | Keka,Bayz | MINOR+  | Y     |
| G14 | Mobile apps                       | Bayz,Keka | MINOR+  | P     |
| G15 | Pipeline security scanning        | Keka      | MINOR   | Y     |
| G16 | Bank payments integration         | Bayzat    | MINOR   | P     |
| G17 | Privacy-law paper for the UAE     | Bayz,HONO | MINOR   | Y     |
| G18 | Published API docs, status, SDKs  | Keka      | MINOR   | Y     |

(+ means: minor for a bank's HR team, strong for the employee base.
* means: blocker if the bank reads CBUAE Art 6.1 to cover payroll.)

### G01 Independent attestation (ISO 27001, SOC 2 Type II)

- Competitors. Bayzat: "ISO 27001 : 2022 & SOC 2 Type 2 Certified" and "Upon
  request and under NDA, we can share summaries of our ISO/IEC 27001:2022
  certificate and SOC 2 Type II audit report" [S1], T1 marketing, FULL. Keka:
  "The Data Processor is certified for ISO 27001:2022 and has been assessed in
  compliant with the controls stipulated in SOC 2 Type II." [S3] Annexure A.1,
  T1 contract, FULL
  (note the wording: ISO "certified", SOC 2 "assessed"). HONO: "We are ISO/IEC
  27001, SOC 1, SOC 2 and GDPR certified" [S5]. Darwinbox lists ISO 27001, ISO
  27701, SOC 1 Type 2 and SOC 2 Type 2 [S6] EXTRACT. gulfHR: "ISO-certified,
  Azure-hosted infrastructure" [S7] EXTRACT. ZenHR: "ZenHR is SOC 2 compliant"
  [S8] EXTRACT, T3. Zoho: "ISO/IEC 27001 Valid Upto : 21-Aug-2028" with a
  certificate reference "IS 642819", and "Zoho is SOC 2 Type 2 compliant", audit
  period "December to November annually" [S16], T1 marketing, EXTRACT. Zoho is
  the one vendor whose page shows a certificate reference and validity date.
- What I could not see: no page named the certification body or showed an issue
  date; none showed a SOC 2 audit firm. Only Zoho gave a validity date and an
  audit period. "Certificate not sighted" for every vendor.
- Bayzat's SOC 2 scope is stated as "security, availability, and
  confidentiality, among the five Trust Services Criteria" [S1]: three of five.
  Full reports go only "upon request and under NDA".
- Ours: missing. No certification of any kind (security-checklist.md intro:
  "Nothing here has had an external penetration test"; no ISO or SOC file in
  `docs/`). The ops docs describe controls; none is attested.
- Weight: BLOCKER as a first-pass gate in a normal vendor-risk process
  (judgement). If the bank hosts and audits the system itself, the vendor
  certificate matters less and the bank's own audit of our code, process and
  controls matters more (untested).
- Closes it: ISO 27001 certification of the company's ISMS, or a SOC 2 Type II
  report, or both; or an accepted substitute (bank audit plus independent
  penetration test plus code escrow). A SOC 2 Type II report is by definition
  about controls "operating effectively over time" [S1 FAQ], so it cannot be
  produced on day one. Cost and time: unknown (no source read).
- Before a first paying bank: P. A readiness assessment and a Type I or
  substitute package is possible; a Type II report or an ISO certificate on the
  bank's timetable is doubtful.

### G02 Third-party penetration test

- Competitors. Bayzat: "We engage independent, certified firms to perform
  quarterly penetration tests and continuous vulnerability scanning." [S1] Keka:
  "Keka leverages 3rd party penetration testing firms several times a year"
  [S2]. Darwinbox: "All audits and VAPT assessments are performed by Cert-IN
  empanelled auditors" [S6]
  (EXTRACT; an Indian government-empanelled auditor body). HONO: "Regular
  third-party audits and vulnerability assessments (VAPT)" [S5]. gulfHR:
  "penetration tested" [S7]. No report or date shown.
- Ours: missing. security-checklist.md: "External penetration test. None. Needed
  before real payroll data." The review of 2026-11-29 was done by an AI agent,
  "No SAST tool (semgrep, CodeQL) was run".
- Weight: BLOCKER (our own checklist says the same).
- Closes it: an outside firm tests a production-like deployment, we fix and
  retest, we can show a summary letter. Cost and time: unknown.
- Before a first paying bank: Y.

### G03 UAE hosting, stated and offered

- Competitors, exactly as stated:
  - Keka marketing: "Keep payroll data securely hosted within UAE infrastructure
    to meet regional data residency and security expectations." [S4] EXTRACT.
    Keka contract: storage is "in the data centre region(s) selected for the
    Controller's tenant, which may include Central India, North Europe, Central
    US, Southeast Asia, and the UAE" [S3] cl. 6. So UAE is an option in the
    contract, not a promise for every tenant.
  - Bayzat: "Your data is stored in secure, tier-1 data centers located as
    required by local regulations." [S1] No country is named.
  - Zoho: two UAE data centres, Abu Dhabi and Dubai [S13] T2, dated "January 15,
    2026" on the page (the opening may be earlier; I did not find Zoho's own
    announcement). Whether People and Payroll run there is not verified.
  - Oracle: its cloud infrastructure lists "UAE East (Dubai)" and "UAE Central
    (Abu Dhabi)" as "Live" (page updated 2026-11-04) [S17] T1, EXTRACT. Whether
    a given HCM tenant is placed there is a contract matter, not read.
  - SAP: a 2018 trade report says SAP opened its first UAE cloud data centre and
    lists "the SAP SuccessFactors human resources management system" among
    solutions live on it [S18] T2, EXTRACT, 2018-08-16. Current placement of
    SuccessFactors tenants: not verified. (A 2021 SAP data-centre list was
    opened and not used: its Dubai row could not be tied to one product.)
  - HONO, Darwinbox, gulfHR, ZenHR: no region named in what I read
    ("not found"). HONO says AWS; gulfHR says Azure; Darwinbox says AWS; Keka
    says Azure and AWS [S2].
  - Odoo Online: the Middle East and Southern Asia hosting region lists
    production in "India, Saudi Arabia", not the UAE; backups in Europe and
    Canada (privacy page, effective 2026-09-24) [S19] T1, EXTRACT. A self-hosted
    Odoo has no such limit.
- Ours: missing. No UAE host chosen (LEDGER 24an). The demo is on Render
  (static site) and Neon, which "has no UAE or Middle East region"; "Real client
  deployments choose their own host and region per client". `deploy/` runs on
  one Docker host with compose; TLS is the operator's job; "Managed database
  path ... untested" on RDS, Cloud SQL or Azure.
- Does the CBUAE text force this? For a bank, Art 6.1 says the "Master System of
  Record, which includes all Confidential Data, is continuously maintained and
  stored within the UAE" [S9]. I re-read the definitions at source (section 6,
  [S9] extract): "Confidential Data" is "Account or other data relating to a
  Bank customer", so payroll data is not Confidential Data. But "Master System
  of Record" is "the collection of all data, including Confidential Data,
  required to conduct all core activities of a Bank, including the provision of
  services to clients, managing all risks, and complying with all legal and
  regulatory requirements". Art 6.1 binds the Master System of Record, not only
  Confidential Data. Whether a bank's payroll and WPS data is part of it is
  arguable (payroll is needed to comply with law); the bank's own classification
  decides. This adds an open question to the repo note [S10], whose sentence "HR
  data is not Confidential Data" is true but stops short of Art 6.1. Candidate
  row for `docs/legal/register.md`. Safe planning assumption: a bank may require
  its HR and payroll records to stay in the UAE. Also relevant: whether an HR
  SaaS is a "Material Business Activity" ("potential, if disrupted, to have a
  significant impact on the Bank's business operations") is the bank's call; if
  yes, Art 8.1 needs the Central Bank's prior non-objection. The PDPL separately
  restricts transfers out of the State (Arts 22 and 23, repo note
  `2026-11-26-pdpl-primary.md`). No named bank's policy was read.
- Weight: STRONG; BLOCKER if the bank reads Art 6.1 to cover payroll, or its own
  policy says in-country only.
- Closes it: pick an in-UAE host (client-chosen), run `deploy/` there, test the
  managed-database path, write the region into the contract. Cost and time:
  unknown.
- Before a first paying bank: Y.

### G04 Contract paper: DPA, sub-processors, breach notice, audit

- Competitors. Keka publishes a DPA [S3]: breach notice "within 72 hours" (cl.
  8); sub-processor list on its website (cl. 9); "Trust Vault" access and
  assurance reports once in 12 months, plus a questionnaire and, only where a
  legal right exists, an audit (cl. 12); data retrieval for 30 days after
  termination, then deletion, backups kept "not less than ninety (90) days" (cl.
  11); a DPO
  (Annexure A.8). Weak points a bank would negotiate: "may engage or replace
  Sub-Processors without prior notice when necessary" (cl. 9b); "Applicable Law"
  is listed as GDPR, India's DPDP Act and CCPA, with no UAE PDPL (cl. 2b); the
  uptime promised in Annexure A.7 is "a minimum of 99.8%", while the security
  page says "above 99.9%". Bayzat: no DPA read; says assurance under NDA [S1].
- CBUAE bank rules say what the contract must hold: data ownership
  (5.1, 4.2), "unfettered access to all of its data" including at termination
  (5.2), data protection and destruction after termination
  (5.3), UAE information-assurance standards (5.4), no third-party access to
  Confidential Data without authorisation (5.5), limits on subcontracting (5.6),
  Central Bank access and on-site visits (5.7), breach notice "without undue
  delay" (5.8), a formal contract (5.9) [S9] EXTRACT. For insurers: Art 12 of
  the insurer regulation [S10].
- Ours: missing. No DPA, no sub-processor list, no breach-notification procedure
  ("beyond 'involve counsel' in the runbook", security-checklist.md), no
  audit-rights clause, no exit terms. 24ak
  ("data is never deleted") conflicts with 5.3 and with Keka-style deletion
  terms; the owner has not decided (24ak "Open conflict").
- Weight: BLOCKER (a contract cannot be signed without it); easy to close.
- Closes it: write the DPA and annexes to the CBUAE 5.1 to 5.9 list, a
  sub-processor list (host, email, error reporting), a breach procedure with a
  notice period, an exit and destruction clause, and decide 24ak. Cost: unknown;
  needs a UAE lawyer (we have none: LEDGER 24t, advisor is the gate).
- Before a first paying bank: Y.

### G05 Uptime commitment and status history

- Competitors. Bayzat: "99.9% uptime guarantee" [S1]. Keka: "above 99.9%" [S2]
  and "a minimum of 99.8%" as the contractual floor in the DPA [S3] (a bank
  would hold the vendor to the floor, not to the reported figure). Darwinbox:
  "99.99% uptime between 2017 & 2021" [S6] (a past period, not a promise). Zoho
  publishes a live status page with per-service 7-day uptime; for its US data
  centre it shows Zoho People 100% and Zoho Payroll 99.98% for the week to
  2026-11-28 [S15] (the UAE data centre's figures were not seen). No public
  status page found for Bayzat, Keka or ZenHR in my searches ("not found", not
  proof of absence).
- Ours: missing. No SLA and no status page. Parts: `GET /healthz` and `/readyz`
  are built and tested; error reporting is built and tested only against a fake
  transport ("Sending to a real GlitchTip or Sentry server: NOT run"); alert
  rules are described only
  (monitoring-runbook.md section 1).
- Weight: STRONG.
- Closes it: write an SLA we can keep with one host; stand up a status page; run
  real uptime probes. A history cannot be bought. Cost: unknown.
- Before a first paying bank: P (terms and page yes; history no).

### G06 Recovery targets, disaster recovery, backups

- Competitors. Keka: "Recovery Point Objective (RPO) and Recovery Time Objective
  (RTO) when applied for data within same geography is 5 seconds and 1 Hour
  respectively. We have 45 days point in time restoration" and, across
  geographies, 12 hours and 1 hour [S2]. Bayzat: "real-time backup systems,
  failover infrastructure, and regular testing" [S1], no numbers. Keka Annexure
  A.7b: "an active-active set-up for disaster recovery" [S3].
- Ours: built, not independently verified (restore test: runbook section 4
  restores into a scratch database and verifies the audit chain; run by us).
  Parts that are missing: RPO and RTO (no figures); Dumps are "written in clear
  on the host", not encrypted, not shipped off-host, not scheduled
  (security-checklist.md). Receipt files are outside the dump (full code review
  section 9, item 5). No multi-zone design; one compose host.
- Weight: STRONG (CBUAE Art 6 and operational-resilience rules make a bank ask;
  the exact bank rule was not read).
- Closes it: scheduled encrypted off-host backups, WAL archiving, a stated RPO
  and RTO that the design can meet, a tested restore drill with timing, a
  written business-continuity plan. Cost: unknown.
- Before a first paying bank: Y.

### G07 Support organisation, hours, Arabic

- Competitors. Keka: "Named contacts, in-person support, and premium SLAs" and
  "named CSMs, periodic health checks, executive reviews, and strict SLAs" [S4]
  (marketing, EXTRACT). gulfHR: "24/7 support included" [S7]. Bayzat customers
  on Trustpilot: "Customer support is polite and usually responds, but it's
  never fast." (search-result text; Trustpilot score "2.5 out of 5, 11 reviews",
  T3, not opened in full; see section 7, item 3). The earlier repo file reports
  "5h chat replies" for Bayzat.
- Ours: missing. One founder plus AI agents. Arabic screens exist but "native
  Arabic review is explicitly waived" (full-code-review.md item 11; LEDGER 24u).
  Ruling 24am: if a fix cannot be made, the owner is emailed; no on-call roster
  exists.
- Weight: STRONG.
- Closes it: a stated support window and response times we can meet; a named
  backup person; an escalation path; Arabic review by a native reader. A 24/7
  promise cannot be kept by one person. Cost: unknown.
- Before a first paying bank: P.

### G08 Company size, funding, years in business

- Competitors. Keka: "$57M Series A" and "5,500+ companies running on Keka" (own
  about page, marketing) but "Trusted by 10,000+ organizations globally" on its
  UAE page of 2026-09-10 [S4]: the 5,500 figure sits on its about-page history
  and the 10,000 figure is its current claim, so the vendor's own numbers are
  not a stable basis. Tracxn shows $59.2M total funding and 886 staff on
  2025-04-30 [S14] T3. The Keka UAE page shows no bank among its customer logos
  (RVCJ, Astrotalk, Plum, Yulu, Randstad, BYD, eBay, Grant Thornton, OnePlus,
  Cleartax, Jupiter, Xoxoday). Bayzat: "Join 4,000+ companies" [S1]; the earlier
  repo file records a $25M Series C
  (2022) from a trade source (not reopened). gulfHR: "20+ Years" [S7]. Zoho,
  SAP, Oracle: global listed or large private companies (not re-sourced; common
  knowledge, unsourced here).
- Ours: one founder, no paying client, no revenue, no funding recorded in the
  repo (not found). No continuity plan if the founder is unavailable; no
  source-code escrow.
- Weight: BLOCKER in a standard vendor-risk review (financial standing,
  continuity); a bank-owned private repository softens it (the bank keeps the
  code) but does not remove it.
- Closes it: not closable by effort. Partial mitigations: source and build
  escrow, a named technical successor, cyber and professional indemnity
  insurance (an assumption of normal practice; no source read), a small-vendor
  exception from the bank.
- Before a first paying bank: N.

### G09 Bank and finance references

- Competitors. Oracle: "First Abu Dhabi Bank (FAB), the UAE's largest bank, is
  implementing Oracle Fusion Cloud Human Capital Management
  (HCM) to consolidate its human resources (HR) function on the cloud" and
  "Oracle Payroll will look to provide FAB with a highly configurable, unified
  solution" [S11] T2, 2025-01-24, EXTRACT (an implementation announcement, not a
  completed deployment). No bank or insurer appears among the customer logos on
  Bayzat's security page [S1]; gulfHR shows Al Maha, Brass, Mars-Wrigley, Fresh
  Express, DMG Events and BASF [S7]. SAP SuccessFactors at UAE banks: I could
  not confirm from a source I trust (a partner blog said so; not used). Keka
  (see G08), ZenHR, HONO, Darwinbox UAE financial-sector customers: not found.
- Ours: missing. The first client is meant to be a bank and the second an
  insurer (LEDGER 24l); no signed reference exists.
- Weight: STRONG. Note the market reading: of the vendors I could read, only
  Oracle shows a UAE bank. Small HR vendors are not winning UAE banks visibly;
  that cuts both ways (the bar is high, and the field is thin).
- Closes it: only by winning and delivering the first one.
- Before a first paying bank: N.

### G10 The product runs as a real, deployed service

- Competitors: live multi-tenant products with thousands of customers
  (their own counts, marketing).
- Ours: built, not independently verified (API side) and missing (a deployed,
  wired product). Full code review section 5: "BLOCKER
  (confirmed): `apps/web/src/main.tsx` ... The web build has no route to the
  API." On this branch `ApiProvider` is referenced only inside
  `apps/web/src/api` and `session/SessionReminder.tsx` (grep). The deployed site
  is a static demo on fictional data. The API side is tested (people, leave,
  time, pay run with entered amounts, SIF, approvals, expenses, letters, SSO,
  webhooks, API keys, ledger) but "None is browser-verified against the API".
  The tenant module switch is not enforced by the API: nothing in
  `packages/api/src` reads `tenant_module_settings` (grep, still true on this
  branch). The review also found two pay computations; I did not re-verify
  whether that is closed.
- Weight: BLOCKER (nothing to buy yet).
- Closes it: wire the web to the API behind a build flag; remove the demo shell
  from client builds; one browser walk per role against a running API; enforce
  modules on the server.
- Before a first paying bank: P (depends on the slice plan, not on external
  parties).

### G11 Bank-grade deployment controls

- Competitors. Keka: "web application firewall and network-level firewalling",
  DDoS defences, TLS 1.2 or 1.3, database access "restricted to three senior
  executives", and support access only when "granted access by you explicitly"
  with "a secure one-time random password" that lasts "at most an hour" [S2].
  Keka DPA: encryption at rest and in transit [S3]. HONO: under "Transparent
  Data Encryption", "Sensitive HR data is protected with TDE within SQL Server
  environments, and all backups are fully encrypted", and "Logical separation of
  every customer's data using unique system-generated identifiers" [S5].
  Darwinbox: "Logical separation of data with separate web containers for each
  customer" [S6].
- Ours: built and tested for AES-256-GCM per-company data keys wrapped by a
  master key, non-superuser runtime role, security headers, shared throttle,
  hash-chained audit (detail in section 3). Missing: WAF, KMS or HSM for the
  master key ("The key is an environment variable on the host"), backup
  encryption, TLS in `deploy/`, edge rate limits, alerting, log shipping to a
  SIEM (not found), image signing, a production-grade image (it runs TypeScript
  through tsx and ships dev dependencies). No customer-granted, time-boxed
  support access exists
  (not found).
- Weight: STRONG.
- Closes it: mostly engineering, all inside our control. Cost: unknown.
- Before a first paying bank: Y for most; the KMS depends on the host chosen.

### G12 Change control, people controls, key-person risk

- Competitors. Keka: "static code analysis tools and human review processes"
  [S2]; "All Data Processor's employees undergo a third-party background check"
  and "Employee roles are reviewed at least once every six months" (Annexure
  A.4); a named DPO (A.8) [S3]. Bayzat: its certified scope is described as
  "Comprehensive organizational, people, physical, and technological security
  controls" [S1].
- Ours: described only. LEDGER 24am: "Fixes are made and checked by Claude and
  its agents, not by the owner"; deploy to a live client system "stays off until
  the owner explicitly authorises a written deploy policy". No ISMS, no
  background checks, no DPO, no second human. Single founder.
- Weight: STRONG. A bank's change-management policy normally expects a named
  human approver for production change (assumption of normal practice; no source
  read). This is also a CBUAE 5.7 matter: the bank must be able to give the
  regulator access to the provider.
- Closes it: a second human reviewer or an outside reviewer on a retainer for
  production changes; a written deploy policy; named DPO or contact. Cost:
  unknown.
- Before a first paying bank: P.

### G13 Enterprise sign-on breadth

- Competitors. Keka: "a provision for integrating with various single sign on
  tools" [S3] and a documented OAuth 2.0 flow with Keka as identity provider
  (search-result title and snippet only; section 7, item 3). Bayzat: Microsoft
  and Google SSO (prior repo file, vendor claim). I found no SCIM statement for
  any UAE HR vendor in what I opened.
- Ours: built and tested. OpenID Connect for Google Workspace and Microsoft
  Entra only (PKCE S256, RS256, state and nonce, identity keyed on `sub`;
  `sso.test.ts`). No SAML and no SCIM (grep of `packages/api/src` finds
  neither). A bank on Okta, ADFS or Ping needs a generic OIDC or SAML
  connection; a generic OIDC IdP is not in the settings
  (`googleHostedDomains`, `microsoftTenantIds`).
- Weight: MINOR for first contact, STRONG if the bank's IdP is neither Entra nor
  Google.
- Closes it: generic OIDC; SAML 2.0; SCIM 2.0 provisioning and deprovisioning.
  Cost: unknown.
- Before a first paying bank: Y.

### G14 Mobile apps

- Competitors. Bayzat: App Store "4.6", "35 Ratings", version 18.2.0
  (store page, EXTRACT [S20]); Android 3.43 from 880 ratings (AppBrain,
  SNIPPET). Keka: App Store 4.5 from 10 ratings and Google Play 4.3
  (SNIPPETS, pages not opened; the App Store snippet includes a complaint that
  "the app seems to freeze / gets stuck loading until it eventually times out").
  Ratings from so few reviews are weak evidence.
- Ours: missing. `apps/` holds only `web`. Mobile web behaviour has audits
  (`docs/demo/mobile-audit-a.md`, `-b.md`) but is checked only on the demo;
  clock-in selfie and push are not built as native.
- Weight: MINOR for the bank's HR and payroll team; STRONG if the employees'
  self-service is part of the deal.
- Closes it: an installable web app is the cheap step; native apps are a
  separate slice and a store-listing burden. Cost: unknown.
- Before a first paying bank: P.

### G15 Pipeline security scanning

- Competitors. Keka: "static code analysis tools" and "infrastructure
  vulnerability scans" [S2].
- Ours: missing (scans); the rest is built and tested. `ci.yml` runs lint (line
  length), typecheck, unit tests per package, a real-PostgreSQL suite, and a
  Docker compose smoke test. No SAST, no dependency audit, no secret scanning,
  no SBOM and no image scan in CI (security-checklist.md "Supply chain").
  Positives: Actions pinned to commit SHAs (workflow header;
  `scripts/hygiene.test.mjs` asserts a 40-character SHA; the header names a
  different file that does not exist) and the base image pinned by digest (same
  test; the security review's "by tag" is stale), every dependency exact-pinned,
  and a one-off `pnpm audit --prod` that returned "No known vulnerabilities
  found" on 2026-11-29.
- Weight: MINOR to STRONG (bank IT will ask for the scan reports).
- Closes it: add CodeQL or Semgrep, `pnpm audit`, secret scanning, an SBOM and
  image scan to CI. Cost: unknown (free tiers exist; not sourced).
- Before a first paying bank: Y.

### G16 Bank payments integration (weak evidence)

- Competitors. Claim level only. A G2 vendor-written profile for Bayzat says
  salaries "are paid through Mudad, Lulu Exchange, SAB or bank transfer" (T3,
  text returned by a search call, page not opened in full). Mudad and SAB look
  like Saudi rails; Lulu Exchange is a UAE exchange house. I did not open
  Bayzat's payments page, and a host-to-host claim in the earlier repo file is
  another agent's read, so I do not rely on it. Keka claims "Generate salary
  information files (SIF) and payroll reports required for WPS salary transfers
  with built-in validations" and mentions "approved banking channels" and
  "Central Bank of UAE requirements" [S4] (marketing). No page I read shows a
  direct connection to a named UAE bank.
- Ours: built and tested for SIF generation (strict layout, IBAN mod 97,
  correction path). No host-to-host or bank API; no named bank connector.
- Weight: MINOR. A bank client has its own rails.
- Closes it: per-client connector work; cost unknown.
- Before a first paying bank: P.

### G17 Privacy-law paper for the UAE

- Competitors. Bayzat: "built to align with both International and GCC data
  protection standards, specifically UAE and KSA requirements" [S1] (a claim).
  HONO lists "PDPL Ready - Kingdom of Saudi Arabia", and GDPR, India DPDP,
  Thailand PDPA; no UAE PDPL badge [S5]. Keka's DPA names no UAE law [S3].
- Ours: built, not independently verified. A legal register that reads Federal
  Decree-Law 45 of 2021 at source (`docs/legal/register.md`, research note on
  PDPL); "no lawyer"; the screens make no compliance claim
  (24s, 24t). No PDPL impact assessment, no retention schedule, no breach
  procedure (security-checklist.md).
- Weight: MINOR now; becomes STRONG at contract stage with G04.
- Closes it: UAE counsel review of the register and DPA; a retention schedule; a
  breach procedure. Cost: unknown.
- Before a first paying bank: Y.

### G18 Published API documentation, SDKs, status

- Competitors. Keka runs a public developer site with a REST reference, OAuth
  bearer tokens with scopes (DPA Annexure A.2e [S3]) and an `llms.txt` index
  (search-result snippet; section 7, item 3).
- Ours: built and tested. Scoped API keys (SHA-256 stored, default-deny), signed
  webhooks with an SSRF guard (`apikeys.test.ts`, `webhooks.test.ts`), and `pnpm
  openapi` writes a spec
  (`packages/contract/src/write-openapi.ts`). No public developer portal, no
  sandbox for a client, no SDK found.
- Weight: MINOR.
- Closes it: publish the generated spec and a sandbox tenant.
- Before a first paying bank: Y.

## 3. Where we are ahead or equal (evidence, and what is unproven)

Each item is a design property checked by our own tests and AI reviews. None is
independently verified, so none is yet an advantage that a bank has seen.

1. [built and tested] Tenant isolation enforced in the database. Row-level
   security on every tenant table, forced for the table owner; the API role is
   not a superuser, has no BYPASSRLS, owns nothing, and the API refuses to start
   otherwise. Executed catalog check on `8a0461b`: 115 tables, all but five
   global tables have RLS enabled and forced (24ae and 24ai have since added two
   more global tables, `throttle_counters` and `sessions_archive`), 125
   policies, none without the company function; cross-tenant probes returned 403
   and 404; a positive control returned 200
   (security-review.md baseline table; `rls-catalog.test.ts`; the
   real-PostgreSQL suite runs in CI and fails if skipped). Vendors say "logical
   separation" by identifiers or containers [S5][S6] and "multi-tenant storage"
   with application-level authorisation
   ([S3] Annexure A.2d). Mine is a stronger design statement; it is not proof
   against an outsider's test (G02).
2. [built and tested] Two-person and fresh-factor controls on money. Pay-run
   approval needs an owner session with a second factor, a person other than the
   creator, a draft run, and re-hashed inputs
   (`payroll/pay-runs.ts`); a recent-MFA window on ten named routes (migration
   2019; `recent-mfa-and-jobs.test.ts`: an older code asks again, a step-up with
   a fresh code reopens the window); `owner-step-up.test.ts` (a password-only
   session cannot invite an owner; six other owner-only writes refuse it too);
   ledger grants with separation of duty in the database. Bayzat claims
   "Critical workflows like payments processing and changing sensitive employee
   data require re-authentication" and "Custom Approval Flows" [S1]: equal in
   claim; ours is checked by tests, theirs by an auditor we cannot see.
3. [built and tested] Tamper-evident audit. Hash-chained, append-only per
   company, update, delete and truncate refused by triggers, allowlisted fields
   so secrets are not written, a verify command, and a detected deliberate edit
   (runbook 7.2; `audit.test.ts`). Vendors say "Every action is logged and
   timestamped" [S1] and "audit trails" without a tamper claim in the pages I
   read.
4. [built and tested] Field-level encryption with context binding. AES-256-GCM
   with per-company keys, associated data binding company, table, column and
   row; `keyring.test.ts` (round trip, wrong AAD refused, another company's key
   refused); versioned master keys and a re-wrap job are described in LEDGER
   24ai as tested on pglite and a real PostgreSQL (I did not open that test).
   Vendors say "encrypted at rest" [S3][S5]. Gap: master key in an environment
   variable (G11).
5. [built and tested] Authentication hardening. scrypt (N 2^16), delayed rather
   than locked wrong passwords, a database-shared throttle that holds across
   instances and restarts, uniform 401 for unknown, wrong and SSO-only
   (24ae; `throttle-shared.test.ts`, `throttle-pg.integration.test.ts` on a real
   PostgreSQL). Note two repo documents are stale on this: the security review's
   "open" list (per-process throttle) and its "locked" description are
   superseded by 24ae and 24ai; the checklist's own "Not done" list still holds
   rows that code now answers (headers, throttle, Actions SHAs).
6. [described only] Code and data ownership. If a client holds a private
   repository and its own database, it can inspect the code, run its own scans,
   and is better placed to meet CBUAE 5.2 ("unfettered access to all of its data
   ... upon termination"). A multi-tenant vendor can only offer a contract and a
   30-day retrieval window
   (Keka [S3] cl. 11c). This is a design property; not tested with a bank; and
   it moves operational duties (patching, backup, TLS) to whoever hosts (G11).
7. [built, not independently verified] Tailoring per client (sector profile,
   modules, role grants, rule packs, signed packs verified with ed25519 in
   `tenant/pack-apply.ts`). Built in part: the API does not read the module
   switches yet (G10). Odoo is the closest peer in "self-hostable and
   customisable"
   (its hosting list is in G03, [S19]), with a large partner base we lack.
8. [built, not independently verified] Masking by role and type. Server-side
   money masking in the ledger
   (`view-pay-cost` grant, owner is no exception) and one serialiser for people
   data; client masking is by regex fallback and weaker
   (full-code-review 4). Vendors say role-based access [S1][S3]; none states
   per-field pay masking in the pages read.
9. [built and tested] Input handling. Upload sniffing by magic bytes, size caps,
   SSRF guard on webhooks, parameterised SQL with identifier maps, CSV formula
   guards, letter-PDF sandbox (security-review "Checked and found sound"). EXIF
   is not stripped (finding 9, open).
10. [described only] Contract honesty on law. Vendors' DPAs and pages claim
    compliance; our screens make no compliance claim, and every legal row cites
    a primary text with a stated gap (24s). This is a trust asset only if a bank
    values caution over reassurance.
11. [built and tested] Equal: WPS SIF generation (all vendors claim it), TOTP
    MFA, role-based access, scoped API keys and webhooks, encryption in transit
    and at rest
    (when TLS is added).

## 4. Due-diligence questionnaire, with our answer today

Built from CBUAE Outsourcing Regulation for Banks Arts 4 to 9 [S9], the insurer
Art 12 [S10], the Keka DPA headings [S3], and the Bayzat and Keka security-page
headings [S1][S2]. Lines marked (general) are common vendor-risk topics I did
not source here; treat as a prompt, not a citation. "Answer" is the honest
answer on 2026-11-29.

Governance and assurance
1. Do you hold ISO/IEC 27001 and/or SOC 2 Type II? Issuer, scope, date, report
   on request? [S1][S3] No. None. (G01)
2. Last independent penetration test: firm, date, scope, open findings?
   [S1][S2][S6] None done. Internal AI review only. (G02)
3. Do you have a documented ISMS, risk register, policies, annual internal
   audit? [S1] No ISMS. Controls documented in `docs/ops/`.
4. Do you have a DPO or named security officer? [S3] A.8 No. Owner is the only
   person.
5. Are staff background-checked and bound by confidentiality? [S3] A.4 One
   person; no process; no employees.
6. Financial standing and continuity: audited accounts, insurance, escrow?
   (general) None to show.

Data location, ownership and law
7. Where exactly is our data stored and processed, and is every copy
   (backup, logs, error reports) in the UAE? [S3] cl. 6, [S9] 6.1 No host
   chosen. Demo is outside the UAE. Error reports go to a backend chosen per
   client (24al: UAE-hosted GlitchTip preferred); not run end to end.
8. Do we own all data; can we get a full export at any time and on termination?
   [S9] 4.2, 5.1, 5.2 Design yes (data in the client's database); no export tool
   or contract term written.
9. How is data destroyed after termination, backups included? [S9] 5.3 [S3] cl.
   11 Not decided: ruling 24ak says data is never deleted; the privacy-request
   path is open.
10. Any transfer outside the UAE, and on what legal basis? [S9] Art 6, PDPL Arts
    22 and 23 None intended per client; not stated in paper.
11. Which sub-processors do you use, and how are we told of changes? [S3] cl. 9
    No list. Likely: host, email provider, error backend, SMS or WhatsApp
    provider; none contracted.
12. Do you share data with any third party without our authorisation? [S9] 5.5
    Design: no. No clause written.
13. How do you meet the UAE data protection law for an HR processor?
    (PDPL) Legal register exists; no lawyer; no DPA.

Regulator and audit
14. Will you give the Central Bank access, including on-site? [S9] 5.7 Not
    written. A client-held repository helps; a clause is needed.
15. Do you support our right to audit you? [S3] cl. 12d No clause.
16. Will you report your arrangements for the outsourcing register and
    non-objection file? [S9] Arts 3 and 8 We can supply descriptions; no pack
    prepared.
17. Do you maintain the security standards we name, including UAE
    information-assurance standards? [S9] 5.4 Not mapped to any named UAE
    standard (not found in repo).

Incident and continuity
18. Breach notification: trigger, time limit, content? [S9] 5.8 [S3] cl. 8 (72
    hours) None defined.
19. Incident response plan, last exercise? [S2] No written plan beyond the
    monitoring runbook (fix-session chain "Described only").
20. RPO, RTO, backup frequency, encryption, location, last restore test? [S2] No
    targets. Restore tested by us; dumps unencrypted.
21. Business-continuity plan and key-person cover? [S1] None. Single founder.
22. Uptime commitment and status history? [S1][S2][S3] A.7 None.
23. Support hours, response times, language, escalation? [S4] None.

Technical security
24. Tenant isolation design and proof? [S5][S6] RLS; tests; no outside proof.
    (section 3, item 1)
25. Encryption at rest and in transit; who holds keys; rotation? [S3] A.5
    AES-GCM per-company keys; master key in env; rotation job built; TLS by
    operator; no KMS.
26. Authentication: MFA, SSO (SAML/OIDC), SCIM, password policy, lockout?
    [S1][S3] A.2c TOTP; OIDC Google and Entra; no SAML or SCIM.
27. Role-based access, least privilege, segregation of duties, privileged access
    to production? [S1][S2] Four roles plus grants; pay actions need second
    factor and a second person; no just-in-time support access.
28. Audit logging: what, retention, tamper evidence, export to our SIEM? [S1]
    Hash-chained audit; verify tool; no SIEM export found.
29. Vulnerability management, patching, SAST and dependency scanning? [S2][S3]
    A.3 Pinned deps; one manual audit; no scans in CI.
30. Secure development: reviews, coding standard, secrets handling? [S2] AI
    review plus advisor; no human review (24am); secrets in env; `check-env`
    refuses placeholders.
31. WAF, DDoS, network segmentation? [S2] None. API bound to 127.0.0.1; TLS
    reverse proxy is operator's job.
32. APIs: authentication, scopes, rate limits, webhooks signing, documentation?
    [S3] A.2e Keys scoped and hashed; HMAC webhooks; throttles; spec generated;
    no portal.
33. Mobile applications and their security? (general) None.
34. AI features: where do model calls go, what data, who can disable?
    (general) None in the API today (security review: "no AI calls exist in the
    API").

Delivery and commercial
35. Implementation approach, time, who does it? Tailored per client; no
    published time. (Bayzat's claim is 2 to 4 weeks, prior repo file.)
36. Pricing model? Not set (no source). Keka and Bayzat quote only.
37. Customer references, ideally in banking or insurance? None yet.
38. Exit and transition assistance, code escrow? Not written.
39. Change management for production releases and rollback? Deploy policy
    pending (24am); no human approver; rollback not defined.
40. Who are your subcontracted staff and where are they? None
    (founder and AI tooling; the AI tooling's own processors are a sub-processor
    question the bank will raise).

## 5. The order in which to close the gaps

Principle: do the cheap, certain, in-our-control items first, start the slow
external items early because their clock is the constraint, and be honest with
the bank about what is not yet closed.

Realistic for one founder plus AI agents (no time estimates sourced):

1. Start now, runs in the background: pick the pen-test firm and the attestation
   route (ISO 27001 or SOC 2 Type II) and start the observation or readiness
   period, because elapsed time is the constraint (G01, G02). Decide with the
   bank which it will accept in place of a certificate (bank-run audit, code
   review, escrow).
2. Paper, all of it writable by us and reviewable by a UAE lawyer: DPA to CBUAE
   5.1 to 5.9, sub-processor list, breach procedure, audit and Central Bank
   access clauses, exit and destruction clause
   (decide 24ak first), SLA draft, support terms, completed answers to section 4
   (G04, G05, G07, G17).
3. Host and deploy: choose the UAE host with the client, run `deploy/` there,
   add TLS, edge limits, KMS, encrypted off-host backups, scheduled jobs, alert
   rules, a status page, uptime probes, and a restore drill with timings; write
   RPO and RTO to what the drill shows (G03, G05, G06, G11).
4. Make the product real: wire the web to the API behind a flag, drop the demo
   shell from client builds, enforce tenant modules on the server, browser-walk
   each role against a running API (G10).
5. Pipeline: add SAST, `pnpm audit`, secret scan, SBOM, image scan; finish items
   from the open findings (EXIF, wrong-value alerting)
   (G15).
6. Identity: generic OIDC, SAML 2.0, SCIM (G13).
7. People and process: a second human or retainer reviewer for production
   changes, a written deploy policy, a named backup contact (G12).
8. Commission the pen test on the deployed stack; fix; retest; hold the summary
   letter (G02).
9. Later, after the first client: mobile app (G14), bank payment connectors
   (G16), developer portal (G18), references (G09).

What is not closable by effort: company size, funding, years, bank references, a
SOC 2 Type II history (G08, G09, G01). Say so to the bank and offer the
substitutes in G08.

## 6. Sources added in the top-up reads

- [S16] Zoho "Compliance at Zoho" page. T1 marketing. EXTRACT.
  https://www.zoho.com/compliance.html
- [S17] Oracle public cloud regions page, "Updated Date" 2026-11-04. T1.
  EXTRACT. https://www.oracle.com/cloud/public-cloud-regions/
- [S18] TahawulTech, "SAP opens cloud data centre in the UAE", 2018-08-16. T2.
  EXTRACT.
  https://www.tahawultech.com/news/sap-launches-data-centre-uae/
- [S19] Odoo privacy policy, effective 2026-09-24. T1. EXTRACT.
  https://www.odoo.com/privacy
- [S20] Bayzat App Store page. T1 store listing. EXTRACT.
  https://apps.apple.com/us/app/bayzat-the-work-life-platform/id1057593226
- [S9b] CBUAE Outsourcing Regulation for Banks, definitions read a second time
  with a stricter extraction prompt (the first extraction put definitions under
  the wrong headings and was discarded).
- Keka UAE payroll page [S4] was re-read in full as markdown; the quote "Keep
  payroll data securely hosted within UAE infrastructure to meet regional data
  residency and security expectations." is on the page as a feature card, with
  the same idea in its FAQ. It is marketing and contradicts nothing in the DPA
  (which lists the UAE as one possible region), but the DPA does not promise it.

## 7. What I could not verify, and limits

1. Certificates. No certificate, report, audit period (except Zoho's stated
   cycle) or certification body was seen for any vendor. Everything above is the
   vendor's own statement.
2. Bayzat date. The Bayzat LinkedIn post [S12] shows no date in what I read. Its
   numeric id suggests mid-2025 but that is my inference, not a shown date, and
   I did not use it as a fact.
3. Snippet-only items, not opened and not load-bearing: Trustpilot score for
   Bayzat (2.5 of 5, 11 reviews, in a search result), AppBrain Android figure,
   Keka App Store and Play figures, Keka developer site titles (REST reference,
   OAuth 2.0 with Keka as identity provider), ZenHR home page FAQ line ("hosted
   in secure data centers"), Paylite and Yomly pages (Yomly's page body returned
   nothing; its title claims ISO 27001; Paylite: nothing read beyond a search
   excerpt), Zoho Payroll UAE WPS guides.
4. Extracts. Where marked EXTRACT the quote came from an extraction tool over
   the page, not from my own reading of the whole page. Full reads (FULL):
   Bayzat security page, Keka security page, Keka DPA, Keka UAE payroll page,
   HONO security page.
5. SAP SuccessFactors and Oracle HCM certifications, SLAs, UAE tenancy placement
   and bank customer lists were not read from SAP or Oracle trust pages. Their
   regions and the FAB announcement are all I have.
6. No vendor was tested. I did not buy, trial or ask any vendor a question, so
   everything about how a vendor behaves in a real security review (what they
   send under NDA) is unknown.
7. Vendor claims about banks. I found no UAE bank named as a customer of Bayzat,
   Keka, gulfHR, HONO, Darwinbox (for UAE) or ZenHR. That is "not found in what
   I opened", not proof of absence. A partner blog said SAP SuccessFactors
   serves UAE banks; I did not use it.
8. Regulation. I read the CBUAE bank outsourcing regulation by extraction (Arts
   4 to 9 and the definitions). I did not read the CBUAE standards that
   accompany it, any CBUAE rule on business continuity or information security,
   UAE information-assurance standards, or any named bank's own policy. The
   insurer rule is cited from the repo note [S10]. This is not legal advice (see
   `docs/legal/register.md`).
9. Costs and times. Every cost and time to close a gap is "unknown". No source
   on audit, penetration-test, hosting or certification price or duration was
   opened.
10. Our side is read from files on this branch. I ran no tests and did not start
    the stack. "built and tested" means a named test file exists on this branch
    and the repo's own reports say it passed. Two repo documents are stale
    against later LEDGER entries: the security review's "open" list (items 2, 3,
    8 and the per-process throttle) and the security checklist's "Not done" list
    (headers, throttle, Actions pinning). I used LEDGER 24ab, 24ae and 24ai, the
    current `ci.yml`, and file greps. I did not re-verify the pay-engine wiring
    finding or whether `auth/login.ts` behaves as 24ae says.
11. The deployment model (client-chosen host, possibly one private repository
    per client) is intent, not a tested delivery process.
12. In the brief and not done properly: pricing model and implementation time
    per vendor. Not found on any page I opened
    (Keka and Bayzat price by quote per the earlier repo file; I did not
    verify). Also not done: trust pages of SAP SuccessFactors, Oracle HCM,
    Paylite and Yomly (not read); no extra UAE vendor was searched for beyond
    the brief's list. Product depth is the other agent's lens.
13. Brief-named ground truth I did not read in full: LEDGER section 24 beyond
    its opening and 24ab, 24ae, 24ai, 24ak, 24am, 24an, 24al and 24l;
    `deploy/docker-compose.yml` (only grepped for read-only, cap_drop, ports,
    healthcheck) and the Dockerfile; monitoring-runbook sections 4 to 12
    (headings only); `docs/ops/runbook.md` outside sections 4 and 7;
    `docs/legal/register.md` beyond rows L01 to L11; `packages/api/src` beyond
    targeted greps. Test files were checked only for test titles that match the
    claim made.

