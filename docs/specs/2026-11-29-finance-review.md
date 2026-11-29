# Finance and bookkeeping module: challenge review

Date: 29 Nov 2026. Reviewer: fresh-context adversarial review. No product
code was written or changed.

Reviewed: `docs/specs/2026-11-29-finance-bookkeeping.md` (S),
`docs/specs/2026-11-29-finance-bookkeeping-appendix.md` (A),
`docs/decisions/2026-11-29-ledger.md` (D).
Checked against: `docs/research/2026-11-29-uae-vat-finance-rules.md`
(rulebook, R01 to R40, Q1 to Q30), both competitor notes, Plans 6, 12 and
16, LEDGER 24b, 24c, 24d, 24l, 24m, and the code in `packages/api`
(migrations, RLS, audit, payroll, files, jobs), `packages/engine` and
`packages/contract`.

This is engineering review, not legal or tax advice.

## 1. Verdict

READY AFTER FIXES. Not ready to build as written.

The design direction is right: sub-ledger, posting rules as data,
immutable journals, statutory numbers only in packs, evidence labels,
honest "not found" handling. The rulebook citations are mostly accurate
(section 5 lists 41 checks: 30 pass, 6 partly, 4 fail, 1 assumed).

Three problems make the first build waves unsafe:

1. The approval spine and the pay run cannot carry the control the spec
   sells as its lead (F1, F2). The spine accepts one subject type and
   requires a claimant employee; pay runs are not on it at all.
2. In sub-ledger mode the VAT recovery proposal is computed from a
   partial population and is then signed as if complete (F3).
3. The slice plan makes slice A too large for one agent and puts the
   backed half (G) last, so the first bank pilot would sit on a demo
   scene for most of the programme (F20, F21).

Fix the blockers and the majors marked "before wave 1" (section 7), then
the spec is buildable. Everything else can be fixed in the slice that
owns it.

Counts: 3 blockers, 18 majors, 14 minors.

Method note. Findings carry file and line references into S, A, D and
into the repo. Where I changed a verdict because of an outside read I say
so (F14, CT Art 30(6), read through the Firecrawl query tool on the same
portal PDF the rulebook cites; a person should confirm it on the page
before the default is changed).

## 2. Blockers

### F1. The approval spine cannot take the new subject types (blocker)

S 411 to 413 says the spine is "reused" with new subject types (`journal`,
`bill`, `period-close`, `tax-decision`, `rule-change`, `gl-release`,
`supplier-change`, `payment-batch`). The code says otherwise:

- `packages/api/migrations/601_approvals.sql` lines 8 and 19: both
  `approval_chains.subject_type` and `approval_requests.subject_type` are
  `CHECK (subject_type IN ('expense-claim'))`.
- Same file: `approval_requests.claimant_employee_id uuid NOT NULL`.
  A period close, a rule change or a GL release has no claimant employee.
- `packages/contract/src/approvals.ts` line 8:
  `SubjectType = z.enum(["expense-claim"])`.
- `packages/api/src/approvals/subjects.ts`: `SubjectFacts` requires
  `claimantEmployeeId`, `total: Fils` and a `summary`.
- Chain tiers are amount tiers; a lock, a rule change or a close has no
  amount.

None of this is in the migration list (A 152 to 168), the shared-file
list (S 745 to 749) or any slice. The first wave would stall at the first
attempt to submit a journal for approval.

Fix. Add a named migration (suggest 1800, before 1801) that drops and
recreates both CHECKs, makes `claimant_employee_id` nullable with a
CHECK tying it to the subject types that need it, and adds a `no-amount`
chain mode. Add `approvals.ts` (contract), `subjects.ts` and the handler
registry to the shared-file list. Put it in slice A0, because every other
slice depends on it. Add a test that every new subject type has a handler.

### F2. Four-person chain vs automatic posting; pay runs off the spine

(blocker)

S 115 to 119 (principle 2): posting an already-signed event is automatic.
S 422 to 423 and A 33 to 34: for a pay run "the preparer, approver,
poster and releaser are four different people (N2 #1)". A pay run is
"approved by the existing chain".

- If posting is automatic there is no human poster; the claim is three
  humans and the system. The headline lead (S 694, A 216) rests on four.
- `packages/api/src/payroll/pay-runs.ts` `approvePayRun`: the approver
  must be the owner role with an MFA session, not the creator. It does
  not use the approval spine (Plan 6 ruling 10 says pay runs keep Plan 3's
  checks). There is no chain, no tiers, no second approver.
- `007_payroll.sql` allows only `draft`, `approved`, `void`, and
  `pay_runs_draft_only` raises on any UPDATE once the status is not
  `draft`. A `posted` or `released` state cannot be added to `pay_runs`
  without changing that trigger. The state must live in new tables.
- `pay-runs.ts` and `expenses/reimburse.ts` need an outbox write in the
  approval transaction (S 256 to 260). Those files are not in the shared
  list.

Fix. Decide the control: either (a) a human "post" step (a person
confirms the generated journal against the run totals; the system never
posts a pay run alone) and keep four, or (b) state the claim as three
humans plus rule-based posting. Model release as new rows
(`payroll_postings`, `payroll_releases`) that reference `pay_runs.id`;
leave `pay_runs` untouched. Add the pay-run and reimbursement files to
the shared list. Re-label N2 #1 until the chain is shown working.

### F3. Sub-ledger VAT recovery proposal rests on a partial population

(blocker)

S 289 to 293 and S 352 to 353: a named person signs one `tax_decision` per
period and Plan 12's `claimedVat` "is that signed figure"; Boxes 3, 9, 10
and adjustments "come from the ledger".

In bank and insurer profiles the ledger holds only the purchases our
modules originate (S 47 to 56). Box 9 and Box 10 would be understated;
the residual ratio (ER 55(7)) and the AED 250,000 actual-use test
(ER 55(11)) are entity-wide, so a recovery figure signed from our slice
alone is wrong in kind, not only incomplete. Plan 12's engine
(`Vat201Doc.claimedVat`, `computeVat201`) takes whole-return documents;
it will not flag that the core's own purchases are missing.

Fix. In sub-ledger mode: (a) label the working "input tax from this
product's postings only"; (b) require an imported "other input tax
per box" block with evidence file, as the output boxes already are
(S 352 to 353); (c) refuse a `tax_decision` sign-off until the block is
present or the signer records that the core files the return; (d) never
let `computeVat201` run on the partial set without that block. Restate
Slice C acceptance to include a test where the core's purchases change
the ratio. Rename the module output "input VAT proposal" in sub-ledger
mode.

## 3. Majors

### F4. Parts of the spec make the sub-ledger a book of record (major)

D 21 to 23 and S 47 to 56 keep the client's core as the record. But:

- R28 to R31 (A 134 to 137) adopt Commercial Transactions Law
  duties (daily journal, no erasure, books retention) as "now"
  requirements for the sub-ledger. These are the record-keeper's duties.
- S 376 to 381 builds retention classes, legal holds and purge for the
  sub-ledger. S 387 to 389 builds regulator system access and a key
  escrow procedure. S 437 to 443 ships a TB and GL pack and an "auditor
  (internal, external, regulator)" login.
- S 346 produces a VAT working "filing-ready".
- A 45 posts `Dr 1090 Cr 1010` on a statement match: the sub-ledger posts
  cash movements on the bank's own account, which the core also posts.
  Nothing says which lines export in a `gl_batch` (S 460 to 467), so a
  bank's GL receives the payment twice (once from the core, once from the
  batch).

Fix. (1) Mark R28 to R31 "design to the same standard; the record duty
stays with the client in sub-ledger mode; ours only in books mode".
(2) Define the export scope per profile: only the accrual-side lines
export; cash-side lines (1010, 1090 matches) export as memo or map to a
client clearing account; add a reconciliation of our posted total against
the client's acknowledged total by account class, not only in total.
(3) Add a line in the outsourcing register entry that the module is
a sub-ledger and names what it holds. (4) Keep Decision "Revisit if"
(D 66 to 72) and add: revisit if a client reads Art 8.2.

### F5. Region lock is a flag, not a control (major)

S 228 to 230, S 382 to 385, R35 "now" (A 141): "replicate outside UAE: blocked".
A database flag cannot block hosting. `render.yaml`, `render.live.yaml`
and `deploy/` set no region at all. One codebase with per-tenant
configuration (24m) and a shared database cannot keep one tenant's rows
in the UAE and another's elsewhere.

Fix. State that region is a deployment property: one deployment per
region, a boot check that refuses to start when `DEPLOY_REGION` differs
from the company's `region_lock`, and a test of that check. Drop "blocked
replication" from the R35 acceptance; test the boot check and the
outsourcing register entry instead. Record the hosting decision as an
owner item (S 891 to 903 does not list it).

### F6. Lines are not sealed and the hash excludes the sealed detail

(major)

S 154 to 177: UPDATE and DELETE raise; hash covers "header, lines sorted,
rule versions, source ids".

- Lines are INSERT-granted. A later transaction can insert two balancing
  lines into an old journal; the deferred balance check passes. The hash
  check finds it afterwards; the database does not refuse it. Add a seal:
  `journals.line_count` and `total_debit` written at post, a trigger that
  refuses a line insert for a journal not created in the same transaction
  (or a `sealed` flag set by the post function).
- `journal_detail_enc` (S 189 to 190) is outside the hash. Hash its SHA-256, so
  the detail cannot change, and so a later erasure can destroy the key
  without breaking the chain (F27).
- `ledger_heads` needs UPDATE (as `audit_heads`, 002 line 49): anyone with
  the app role can rewind it. Same accepted risk as audit; say so.
- The engine package has no crypto and is `zod`-only
  (`packages/engine/package.json`); `sha256Hex` and `canonicalJson` live in
  `packages/api/src/audit/canonical.ts` using `node:crypto`. S 122 to 123 puts
  "hash canonical form" in the pure core. Put the canonical string in the
  engine and the hash in the API; reuse `canonicalJson` (it already writes
  bigint as a string).

### F7. Pay confidentiality leaks around the edges (major)

S 187 to 194 aggregates pay lines and bans `employee_id` on
`pay-confidential` lines. Gaps:

- A 10 to 14 and S 201 to 203: 1110 (staff loans) and 1130 (fines recoverable)
  carry the employee dimension in clear. They are not class
  `pay-confidential` (S 145 to 148 lists 5010 to 5110, 2110, 2115, 2210 to
  2230 only). A loan balance per employee is as sensitive as pay.
- A 46 "Settlement paid": a leaver's settlement is one person by nature.
  Posted as its own journal, its lines equal one person's gratuity and
  leave pay. Post settlements inside the month aggregate or seal them.
- "Fewer than three people" (S 193) is a warning. Month-on-month
  differencing of an aggregate exposes a joiner or leaver in a larger
  group, and 5010 against 5020 splits a package. Make the threshold a
  block with roll-up as the default, and apply it per account group.
- `employees` has `department_id` only (`005_people.sql` lines 23, 42); no
  branch or cost centre exists in any migration. Dimensioned payroll
  posting (S 231 to 234, S 761 to 767) has no source data. Add the mapping
  (employee to branch, cost centre, with effective dates) as a named
  prerequisite and list `employees` and `departments` in the shared files.
- The company has one data key (`keyring.ts`); "decryptable only with
  `view-pay-cost`" is an application rule, not cryptographic separation.
  Say so. AAD in S 190 (`<company>:ledger:detail:<journal>`) has three
  parts; the codebase convention is `<company>:<table>:<column>:<row>`.
- A rule must force pay-source events onto `pay-confidential` accounts, or
  a new account of class `normal` can receive salaries (S 145 to 148).
  Add that to the rule dry-run.

### F8. Money type is too small and `SignedMoney` does not exist (major)

S 568 names `Money` and `SignedMoney`. `packages/contract/src/primitives.ts`
line 10: `Money = ^\d{1,9}\.\d{2}$`, never negative, at most
AED 999,999,999.99; `toMoney` in `packages/api/src/db/money.ts` throws on a
negative value. `SignedMoney` is nowhere in the repo. A bank's trial
balance, a monthly GL batch total or a cumulative balance can pass AED 1bn,
and reversals and credit notes need signs.

Fix. Define `LedgerMoney` (signed, 15 digits) in slice A0 with its wire
regex and a property test; keep `Money` for pay. Do it before the contract
freeze, since every slice imports it.

### F9. Table and plan overlap with Plans 12 and 16 (major)

A 161 (1806) creates `suppliers`, `bills`, `bill_lines`; Plan 16 migrations
1601 and 1603 create `suppliers` and `bills`. A 166 (1811) creates
`einvoice_inbound`; Plan 12 task 12 and migration 1208 create `einvoices`
and matching. A 181 says Plan 12 F2 (VAT ledger) is "superseded", but
Plan 12 migrations 1201 to 1208 hold that ledger and its tests. A 185
"adopt F1 to F4" and 1806 "create" cannot both stand; F2 (purchase orders
and goods receipts) is needed for the "matched to PO and receipt" step
(S 557; PO reference at S 486).

Fix. Add a table-by-table adoption map: which Plan 12 and Plan 16 tables
are kept, which are replaced, and which plan text is amended before either
plan is built. State that Plans 12 and 16 are amended, not run, for the
superseded parts. Reserve table names. Check the plans' route ids against
`LEDGER_ROUTES`.

### F10. Account types and postings that do not balance in meaning (major)

- 1090 "Payments released, not yet cleared" (A 10): used with credits on
  release (A 44, 61, 200) and debits on match (A 45). It is a credit-normal
  clearing account in the 1xxx range. A contra-cash presentation is a
  normal pattern, but the spec never states the normal side or how the
  balance is presented, and a plain `asset` type would show a negative
  asset. State the normal side, the presentation and the sign for the
  month-end control (S 267 to 270).
- 2410 Intercompany (A 20) is a single liability. The charging entity has
  a receivable. Use a receivable and a payable pair (1150, 2410) per
  counterpart entity, or a signed account with a stated normal side.
- A 75 disposal "Dr 1215; loss to 6110, Cr 1210": proceeds, gain and loss
  are missing, and a loss does not belong in 6110 "IT equipment expensed".
  Add a gain and loss on disposal account, a proceeds line and the VAT on
  a taxable disposal (output VAT, which sub-ledger mode does not hold).
- A 63 "Government fees at cost: 6410 (no VAT; Q7)": Q7 is open, and
  the rulebook (line 203) says never infer VAT treatment. The posting rule
  must take a treatment selector and default to "not decided".
- A 201 to 202: clawback "not yet paid" mentions VAT (DL 63), "already
  paid" does not. If the VAT was already moved from 1415 to 1410 the
  reversal hits 1410. State both. S 645 to 647 lists "charged back" as an event;
  Appendix B2 has no row for it.
- Reconciliation kinds in `recon-match.ts` (lines 29 to 30) are
  `bank-charge`, `not-payroll`, `bank-fee`, `ignore-duplicate`, `carry`,
  `raised`, `reissue`, `hold`, `manual`. A 91 to 99 omit `bank-fee` and
  `manual`. Both need a posting row or a stated "no entry".
- Reimbursements (A 55): Plan 6 ruling 1 pays them outside the SIF while
  the payslip net includes them. State whether 2110 holds the SIF net or
  the payslip net, or the 1090 control will not tie.

### F11. Gratuity and leave accrual treatment (major)

- S 103, S 218, S 585, S 829 cite `computeGratuity`. The function is
  `calculateGratuity` (`packages/engine/src/gratuity.ts` line 174). No
  `computeGratuity` exists anywhere. Wrong plan references break the
  slice E briefing.
- Default provision = statutory entitlement (S 219). `minServiceYears` is 1
  (`gratuity-pack.ts` line 24): the entitlement is zero for the first year
  then jumps, so month 12 books a 21-day charge. Profit and loss timing is
  wrong for an IFRS reporter (both clients). Offer an "accrue from joining"
  option and name the difference journal's accounts. IAS 19 remeasurements
  go to other comprehensive income, which this chart has no account for;
  say the client maps it.
- "Statutory entitlement ... the legal liability" (S 217 to 219): the pack
  marks `dailyWageDivisor` and `partYearProRata` `secondary` and several
  others `convention`. Call it "computed entitlement" and show the
  statuses on the report.
- `calculateGratuity` throws for `gcc-national`
  (`gratuity.ts` lines 77 to 91). The accrual loop must catch per employee
  and flag, not abort the month.
- Leave provision "from `accruedHalves`" (S 829): that is the credit for one
  year. The balance after taken, carried and expired halves comes from the
  balance function in `leave-accrual.ts`. Use that.
- Acceptance check (S 833 to 834): 135 days at 10,000 / 30 is AED 45,000;
  consistent with the pack (divisor 30, tier 21 x 5 then 30). Add the
  figure to the test.

### F12. Period lock semantics are incomplete (major)

S 178 to 186 defines three statuses but not the matrix. Add:

- Who may post in `soft-closed`, and whether system postings of late
  events go to an exception, to the next open period tagged with the
  original period, or both (S 183 says the second; S 258 to 260 treats
  closed-period as an exception).
- The reversal date rule (S 166 to 170) when the original period is closed
  and the current one is also closed.
- Intercompany pairs where one entity's period is closed.
- Time zone for "posting date" (UAE time); month end near midnight.
- Lock exceptions: who approves, expiry, whether an exception can post a
  reversal of a locked journal.
- A test per cell of the matrix, on real PostgreSQL.

### F13. No worker, scheduler or cross-tenant enumeration (major)

S 256 to 260 (outbox worker), S 271 to 272 (month-end accruals), S 308
to 311 (settlement at period end) assume background execution.
`packages/api/src/jobs/jobs.ts` runs jobs "once per `main.ts jobs` call"
from an external scheduler; none is set up (`main.ts` line 42, Ruling 3).
A worker has no tenant, so RLS hides every row; existing jobs use
`SECURITY DEFINER` functions
(1310, 1313). Specify the job, the definer function that lists companies
with pending events, the per-company `withTenant` loop, idempotent retry,
a visible "posting delayed" state, and the owner item for the scheduler.

### F14. CT Art 30(6) names an insurer; the default is the wrong way

(major)

S 628 to 633 (I8): the exclusion read names a Bank; "the rest of
Art 30(6) was not read, so the default for an insurer is that the cap
applies". The portal PDF the rulebook cites (P8, legislation 1582) reads
Art 30(6): "Clauses 1 to 5 of this Article shall not apply to ...
a. A Bank. b. An Insurance Provider. c. A natural person ... d. Any other
Person as may be determined by the Minister." (Read twice on 29 Nov
2026 through a query extraction of the same PDF, the second time with a
neutral "quote Article 30 in full" prompt; still one tool and one copy, so
a person must confirm it on the page.) So the open item looks answerable
now. The flag `interest_cap_exempt` should default the same
for bank and insurer, with the article cited, and I8 closes if the page
confirms it. The wider point stands: S 623 to 626 claims the articles
"read" contain nothing insurer-specific; they were read only in part.

### F15. Overclaimed leads, against the spec's own rule (major)

S 687 to 688: "a lead is claimed only where the research says verified
gap". S 694 and A 216 to 234 then list leads on N2 #1, #5, #6, #7, #14,
#16 and #18, all labelled "likely gap" in note 2, section 5. The check:

- #1 four-role chain: note label likely gap; spec verdict lead; rule breach;
  also F2.
- #5, #6, #7, #16, #18: note label likely gap; spec verdict lead; rule breach.
- #14 leave and tickets: note label likely gap; spec verdict lead; note says
  Odoo has leave; only tickets are open.
- #4 Art 51 cap: note label verified gap vs Odoo only; spec verdict "lead on
  cap" (S 713 "ahead on the Art 51 cap" vs Zoho); Zoho's cap handling was never
  read.
- #13 CT tags: note label verified vs Odoo only; spec verdict lead; Zoho and
  Wafeq not checked.
- #19 e-invoice intake: note label verified vs Odoo only; spec verdict lead;
  Zoho and Wafeq claim ASP status; our reader is "not validated" (S 849).
- #8 API on all plans: note label verified; spec verdict lead; Zoho Books has
  API (note 2 matrix); lead is vs four others.

Also S 712: "ahead on source links, SoD" against Zoho has no evidence.
S 717 to 718 has a garbled sentence ("a bank or bank pitch").

Fix. Use three columns: "verified gap (against whom)", "likely gap",
"parity". Allow "lead" only in the first, and name the vendor. Re-label
every other line "to be shown, not claimed". Strike the Zoho sentence or
cite a source. Remove #19 as a lead until a dictionary exists.

### F16. Security and access model gaps (major)

- Grants (S 414 to 417): no table shape. Specify `finance_grants(company,
  user, entity, grant, expires_at, granted_by)`, a maker-checker for
  granting, and an audit event. Grants are company-wide in S; add entity
  scope (S 228 to 230 has several legal entities).
- Auditor (S 74, 387 to 389): the only principals are four roles plus
  service users (`users.kind`, 1309). An external auditor or regulator
  needs a principal type, an invite path, MFA, an expiry and a log of what
  they read. Not specified.
- MFA: Plan 12 and the pay run require MFA for sensitive acts; the spec
  never mentions step-up for period close, lock exception, GL release,
  tax decision, rule change or supplier bank change. Add it.
- SoD on small tenants: S 422 to 423 needs four people. For an SME
  profile give the chain length as tenant configuration with a floor of
  two and a recorded compensating control (24m). `approval` ruling 12
  already blocks a one-person approval.
- Service users: a posting worker identity must be a service user that is
  never an approver (1309), so `created_by` on system postings is
  defined.
- IBAN: `contract` `Iban = ^AE\d{21}$` (primitives.ts line 17). Overseas
  suppliers and brokers (S 654, A 204) have non-AE IBANs; the field would
  reject them. Add a foreign bank detail type.

### F17. Privacy and data protection thin for a ledger of people (major)

- No protection impact note (24c requires one for features touching
  personal data). Agents, brokers, sole-trader suppliers and employees
  appear with names, bank details and amounts.
- S 376 to 381 purge and S 922 "PDPL erasure against retention" are left
  open, but the design fights itself: `files` rows are never deleted
  (`070_files.sql`), `payroll_app` has no DELETE grant on them, and
  `delete-grants.test.ts` pins the exact list of tables with DELETE
  (the three WFH tables). A purge path needs a definer function, a test
  change and an owner ruling. Immutable journals plus erasure is solved
  by crypto-shredding the sealed detail (F6), not by deleting rows.
- Document reading (S 506 to 516): good limits. Add that the vendor choice
  needs a DPA and a transfer check before any real document is uploaded,
  and that the demo reader must not receive client documents.
- Masking (S 397): "by role" is not defined for TB, GL and packs. Define
  which pay accounts the finance officer sees (a single "staff cost" row
  at entity level) so the P&L is usable without view-pay-cost.

### F18. VAT and tax computation details that will not survive contact (major)

- `vatOnNet` (`vat-line.ts` line 33) rounds one amount; per-line calls
  round per line, against S 163 to 165 and R06. Call it once per document and
  allocate with largest remainder. `checkDocumentVat` allows a tolerance
  of 1 fil by convention (`vat-pack.ts`), not "to the fils" (S 488 to 489).
- `Vat201Doc` has one `treatment` per document and `direction` only
  `sale` or `purchase`. Mixed documents (standard plus zero lines) need a
  line-level adapter; sub-ledger mode has no sales and `computeVat201`
  will raise sale problems. Specify the adapter.
- Per-document `claimedVat` against a per-period decision (S 289 to 293):
  define the allocation of the signed figure to documents.
- Standard rate: the pack marks it `secondary` from a guide example
  (`vat-pack.ts` lines 13 to 21). The rulebook has now read the decree-law
  and the regulation. Re-source it before the VAT working is shown.
- Tax year: ER 55(1) to 55(5) ties the tax year to the return periods, not
  the fiscal year. S 228 to 230 has `fiscal year start` only; add the
  VAT tax-year end (true-up timing S 305 to 307, 250,000 test).
- Box 9 meaning (S 339): the 2021 guide's Box 9 VAT column is the
  recoverable amount. State that irrecoverable VAT is excluded (R19).
- Label `ER55-value-of-supplies` "Arabic in-force text" (S 302): the
  rulebook says that is "my reading" of the Arabic (line 33). Say
  "researcher's reading, not confirmed by counsel".

### F19. Backed status: items missing from the plan (major)

24c lists contract, route, migration, RLS, audit, tests. The spec covers
most (S 575 to 588). Missing from G or from every slice:

- Route registry, examples and OpenAPI entries
  (`registry-*.ts`, `examples-*.ts`, `openapi*.ts`) and a conformance row
  per route (`tests/conformance.test.ts`), plus the leak id map and seed
  rows (`tests/leak.test.ts`, `helpers/seed-rows-*.ts`).
- `delete-grants.test.ts` update (F17), `rls-catalog.test.ts` (every
  tenant table forced RLS with an `app_company_id()` policy: new tables
  pass only if written that way; say so).
- `files` changes: mime allows PDF, PNG and JPEG only (`070_files.sql`
  line 14) so XML needs a migration; there is no page-count column;
  `attached_to` is write-once and single (S 184 to 186 needs a link table,
  which `bill_files` provides, but journals also need one).
- MFA, step-up and idempotency keys on every post route.
- A real-PostgreSQL race suite exists in outline
  (`tests/helpers/pg-concurrency*.ts`); name the new files.
- The `migrate-upgrade.integration` test must cover 1800 to 1814.

### F20. Slice sizes and dependencies (major)

- Slice A is "L (4 to 6 sessions)" yet owns the engine core, contract,
  demo data, three web areas, nine posting streams, sector profiles, the
  commission stream and the ERP preview replacement (S 751 to 771). That
  is not agent-sized. G is "XL, six parts".
- The graph (S 731 to 743) says B, C, D, E, G1 run in parallel after A.
  D's close checklist needs undecided VAT (C), the accrual run (E) and
  the exception queue (A); D's acceptance cannot be met in parallel.
- B's bill lines carry attribution and tax codes (A 161, S 283 to 287),
  which belong to C (1807). B needs C's tax code table first, or tax
  codes move to A0.
- Split allocation is claimed as lead N2 #6, but `cost_allocations` is in
  1813 (G6, last).
- `gl_batches` (1810) is in G5, yet "post to the GL by batch export" is the
  point of D 21 to 23. The first bank pilot has no export until wave 3.
- Shared-file collisions if parallel: `contract/src/index.ts`,
  `engine/src/index.ts`, `contract/src/routes.ts`, `contract/src/approvals.ts`,
  `audit/allowlist*.ts`, `apps/web/src/demo/state*`, `nav/*`,
  `packages/demo-data/src/index.ts` (`fin-*.ts` re-exports), migration
  numbering, and now `pay-runs.ts`, `reimburse.ts`, `employees`
  (F2, F7). The list at S 745 to 749 names the first five and a different
  path for the route groups (F25).

## 4. Minors

### F21. Build order: demo first then backend (minor, process)

S 726 and S 868: the demo scene is built first, then G connects the web
to the API, with a "golden test" comparing demo and engine journals
(S 888). That builds each feature twice. 24c says a demo scene is not a
feature. Prefer thin vertical slices backed first (section 6).

### F22. Rounding and foreign currency detail (minor)

S 239 to 245: the rate has no stated representation (decimal string with
scale, rational), nor does the amount's currency exponent (KWD and BHD use
three places). Define both, and the rounding of rate times amount (HALF_UP
per `vat-pack`, ER 61 "nearest fils"). Add a property test that the
rounding of a split never differs from the document total by a fil.

### F23. E-invoicing timing and field list (minor)

S 528 to 530: for the 50m band the ASP date was 30 Oct 2026; today is
29 Nov 2026, so that date has passed. The screen must show "overdue", not
"due" (S 887 notes 1 Jan 2027 is weeks away). S 535 to 545 lists the
fields while S 546 to 555 says "no field list in code (scan test)". A
zod model of the list is a field list in code; hold it as a data file per
dictionary version. Slice F in wave 3 (S 741) will land after the live
date; move the inbound-XML part earlier.

### F24. Decision 13 details (minor)

S 321 "all five numbers": the text names 375,000, 100,000 and 10,000
(three), plus a cash limit and a 12-month window, which the rulebook does
not give as numbers. List them. R18 (rulebook line 229) says "payable
blocked"; S 315 to 326 blocks input-tax approval only. Pick one and note
the deviation (blocking only input tax is the narrower and more defensible
reading of DL 54 bis, but say so).

### F25. Wrong file paths in the shared-file list (minor)

S 747: `packages/api/src/routes/index (ROUTE_GROUPS)`. There is no such
file; `ROUTE_GROUPS` is in `packages/contract/src/routes.ts` (line 29) and
the groups are `CORE_ROUTES`, `HR_ROUTES`, `DOCUMENT_ROUTES`,
`TIME_ROUTES`, `CHANNEL_ROUTES`. S 576 to 579 should add `LEDGER_ROUTES`
there. S 101 says the ERP preview is `setup/erp/source.ts`; the chart is in
`packages/demo-data/src/wpe-erp.ts` (line 69 onward), and
`apps/web/src/setup/erp/source.ts` is only the loader.

### F26. Wording clashes (minor)

- S 346 "filing-ready for manual entry" against S 932 "no ... ready to
  file". Use "prepared from your records, to be entered by a person".
  Plan 12 F6 also says "filing-ready"; amend there.
- The scan `packages/engine/tests/no-tax-figures.test.ts` bans
  `recoverable` and `5%` in product folders. The chart names 1410 "Input
  VAT recoverable (decided)", 1130 "Fines recoverable", 1140 "Commissions
  recoverable" (A 10 to 14, 193). They will fail the scan once it is
  extended to `src/ledger` (S 588), and S 940 forbids the word as a
  decision. Rename ("Input VAT, decided", "Fines to recover") or scope the
  allowlist, and state which directories are scanned: the scan reads API
  and contract folders, not `engine/src`.
- S 717 to 718 "a bank or bank pitch": typo.
- No emoji, no line over 80 columns in S, A or D (checked). British
  spelling is consistent.

### F27. Hash chain, erasure and retention interplay (minor)

Covered by F6 and F17; one note: the S 376 to 381 extensions (+4, +1, +2)
are the Tax Procedures rules on a 5-year base (TP ER Art 3); the ledger
default is 7 (CT Art 56). Say whether the extensions add to 7 or only to 5.

### F28. Intercompany (minor)

S 235 to 238: two journals in two entity chains need both head locks in a
fixed order (entity id) or two recharges deadlock. Specify atomicity and
the closed-period case. For entities not in a tax group (ER 12) the
recharge is a taxable supply: output VAT for the charging entity (not held
in sub-ledger mode) and input VAT for the receiver. Only the same-group
case is covered.

### F29. Commission VAT and chargeback (minor)

A 193 to 206: see F10. Also agents may be unregistered individuals:
the earned row `1415 if VAT shown` is right, but the decision record
should say brokers' invoices drive FTA Decision 13 checks only where a TRN
exists. I4 stays open.

### F30. Contention (minor)

Every post writes a ledger head row lock, a number-series lock and an
audit-head lock (`appendAudit` locks `audit_heads` per company). A payroll
run of 1,000 lines is one journal; bill intake and statement matching are
many. Measure, and write one audit event per batch for bulk matches. S 881
names only the ledger head.

### F31. Insurer notes (minor)

S 595 to 603: the ER 42 reading matches the rulebook (lines 72 to 75).
Keep "usual reading not confirmed". I6 to I10 stay for counsel; I8 closes
if F14 is confirmed on the page.

### F32. Slice acceptance wording (minor)

S 802 "Box 3 equals Box 10 for a fully recoverable reverse-charge bill" is
right only for an entity with full recovery; the spec's bank cannot meet
it for a real return (F3). Add the partial-recovery variant.

## 4a. Binding rulings (LEDGER 24b, 24c, 24l, 24m)

### F33. No tenant-configuration contribution, no pack path (major)

24m: one codebase, everything client-specific is per-tenant configuration
in a pack that can be exported, reviewed, re-applied and used to seed a
sandbox tenant; "each module agent states which settings it adds"; the
tenant-configuration spec is written "before more modules land". The
finance spec:

- Has no list of the settings it adds. They are scattered: sector profile,
  mode, region lock, fiscal year (S 228 to 230), chart template and
  `ext_code` (S 139 to 142), rule versions (S 254 to 255), chain tiers and
  grant names (S 414 to 417, S 903), thresholds from Decision 13 (S 321),
  ratio method (S 299 to 307), retention classes (S 376 to 381), lock
  matrix (F12). Add one table: setting, scope (company, entity), default,
  who changes it, whether it is exported in the pack.
- Says templates are "then owned by the company" (S 139) with no export,
  import or sandbox seeding path. Rules, chart, `ext_map` and grants must
  round-trip through the pack, versioned.
- Makes no mention of the tenant-configuration spec. I found none in
  `docs/`. Treat it as a prerequisite of slice A0, or A0 must define the
  minimum pack schema itself.
- Slice A acceptance is "against the demo company" (S 751 to 767) with the
  demo's hard-coded names. State that tests run on two seeded profiles
  (bank and SME) from packs, so a hard-coded "bank" word fails.

### F34. The insurer commission stream and the 24l test (minor)

24l's five-part test: UAE, inside the denominator (running the company, not
its line of business), useful to a bank or insurer, not another party's
licensed activity, consistent with privacy decisions. The commission
stream (S 645 to 668, A 193 to 206) is the insurer's acquisition cost: it
passes only because 24l lists "commission clawback" as a priority for the
insurer. The stream is also outside the bank profile. State the test in
the spec, gate the stream to the insurer profile (a bank must never see
the accounts, the dimension or the screens), keep it to gross events from
the insurer's core (no commission calculation, no DAC, S 658 to 662), and
re-check that agents and brokers as individuals fall under the privacy
note (F17). WPS wording: S carries only an entity flag (R36, A 148) and
names no WPS file in the posting tables; pass, but the PRO and
reconciliation demos still carry WPS words (24l "known contradiction"),
and the profile flag must hide them.

### F35. Manual-step lines missing for slices F and G (minor)

24b rule 6 requires "before N steps, after M" per feature. Slices A to E
have a Removes line (S 771, 788, 807, 821, 839). F (S 842 to 854) and G
(S 856 to 869) have none; budgets (S 427 to 429) and the GL release flow
(S 460 to 467) have none either. Add them, or mark the slice as removing
no steps and say why it is still wanted. 24c vocabulary (demo scene,
backed, verified) is used consistently in S 84 to 99.

## 5. Verified claims

Result key: OK = matches; WRONG = contradicted; PART = partly right.

- V1 [OK (needs 1800, F1)] Migrations 1801 to 1814 are free (S 565 to 573, D 60)
  Checked in: `packages/api/migrations` (001 to 013, 070 to 076, 601 to 605, 801
  to 807, 901 to 908, 1301 to 1315); `db/migrate.ts` accepts 3 or 4 digits,
  sorts numerically; this worktree only (other branches not scanned)
- V2 [OK] Plan 12 holds 1201 to 1208, Plan 16 1601 to 1610 (S 565 to 573)
  Checked in: plan 12 line 161, plan 16 line 210
- V3 [OK] Payslips sealed, only run gross in clear (S 107 to 109)  Checked in:
  `007_payroll.sql` header and columns
- V4 [OK] `memberships.role` is owner, hr, manager, employee (S 415)  Checked
  in: `001_tenancy.sql` line 58; `contract/roles.ts`
- V5 [OK] `audit_events` raises on UPDATE and DELETE; head locked `FOR UPDATE`
  (S 166, 171 to 177)  Checked in: `002_audit.sql`; `audit/audit.ts` `lockHead`
- V6 [WRONG (F1)] Approval spine reusable with new subject types (S 411)
  Checked in: `601_approvals.sql`, `contract/approvals.ts`
- V7 [PART (F2)] Pay run goes through "the existing chain" (A 33)  Checked in:
  `payroll/pay-runs.ts` `approvePayRun`; Plan 6 ruling 10
- V8 [PART: sha256 yes; no page count; PDF, PNG, JPEG only] Files store keeps
  SHA-256 and page count (S 480 to 481)  Checked in: `070_files.sql`
- V9 [OK] `ReceiptReader` seam, null by default, schema-checked output (S 482)
  Checked in: `receipts/reader.ts`
- V10 [OK] Engine has `vatOnNet`, `checkDocumentVat`, `computeVat201`,
  `computeCorporateTax`, `einvoicingDeadlines`, `tinFromTrn`,
  `participantIdFor`, `accruedHalves` (S 102 to 105)  Checked in:
  `engine/src/tax/*`, `time/leave-accrual.ts`
- V11 [WRONG name: `calculateGratuity`; cap is `capYearsOfWage` = 2 (OK)] Engine
  has `computeGratuity` with the two-year cap (S 102 to 103)  Checked in:
  `gratuity.ts`
- V12 [OK (it throws)] GCC nationals are refused by the engine (S 222)  Checked
  in: `gratuity.ts` `refuseGccNational`
- V13 [OK (AED 45,000)] Gratuity 6 years on 10,000 = 5 x 21 + 1 x 30 days (S
  833) Checked in: `gratuity-pack.ts` lines 24 to 28, `dailyWageDivisor` 30
- V14 [WRONG path] `ROUTE_GROUPS` in `packages/api/src/routes/index` (S 747)
  Checked in: `contract/src/routes.ts` line 29
- V15 [PART: no `SignedMoney`; 9 digits, non-negative] `Money` and `SignedMoney`
  in contract (S 568)  Checked in: `contract/primitives.ts`
- V16 [PART: scans `api/src/tax`, `einvoicing`, contract tax files only; bans
  "recoverable" (F26)] Plan 12 banned-wording scan applies (S 124 to 126, 588)
  Checked in: `engine/tests/no-tax-figures.test.ts`
- V17 [OK; file path differs (F25)] ERP preview code 2120 (staff loans) typed
  liability (S 101)  Checked in: `demo-data/src/wpe-erp.ts` line 75
- V18 [OK (2125, 2190 differ from A's 2150; not claimed)] Codes 5010 to 5090,
  2110, 2115 match the demo (S 145)  Checked in: `wpe-erp.ts` lines 66 to 72
- V19 [PART: `bank-fee`, `manual` missing (F10)] Recon resolutions are those in
  `recon-match.ts` (A 91)  Checked in: `recon-match.ts` lines 29 to 30
- V20 [OK] Plan 12 `claimedVat` is the decided figure (S 292)  Checked in: plan
  12 line 137; `vat201-types.ts`
- V21 [OK] Plan 16 F1 to F10 as in A 176 to 189; `BankFileExporter`,
  `AccountingAdapter` ports  Checked in: plan 16 lines 11 to 34, 996, 2298
- V22 [OK] ER 42(2) to (4) insurer reading (S 595 to 603)  Checked in: rulebook
  1.5, lines 72 to 75
- V23 [OK] ER 53(1)(a) to (c) tags (S 283 to 288)  Checked in: rulebook 1.7
- V24 [OK ("five numbers" unclear, F24)] Decision 13: 375,000, 100,000, 10,000;
  1 Oct 2026 (S 315 to 324)  Checked in: rulebook line 23, R18
- V25 [OK] ER 55(7)(c) whole percent; 55(9) to (10) true-up; 55(11) AED 250,000
  (S 303 to 307)  Checked in: rulebook line 89
- V26 [OK (base issue F27)] Retention 7, 10, 15 years; extensions +4, +1, +2 (S
  376 to 379)  Checked in: rulebook 3, 4.1
- V27 [OK] CT Art 33(2), 33(7), 32 at 50 percent (S 363 to 369)  Checked in:
  rulebook 3
- V28 [PART: (b) names an Insurance Provider (F14)] CT Art 30(6)(a) names a
  Bank; insurer unread (S 365, 628)  Checked in: portal PDF, Art 30(6)
- V29 [OK] E-invoicing dates by band; exempt financial services out (S 530 to
  534) Checked in: rulebook 2.1
- V30 [OK] CBUAE Arts 6.1, 6.3, 8.1; register, exit, breach (S 49 to 52, 382 to
  394) Checked in: rulebook 4.2
- V31 [OK] Decision 4/2026: whole scans, system access, keys, third party (S 387
  to 394)  Checked in: rulebook 4.1
- V32 [OK] ER 54(2) six months; DL 63 credit note; DL 64 recipient (S 295 to
  297, 357)  Checked in: rulebook 1.2, 1.6
- V33 [OK] Reverse charge posting balances (S 313)  Checked in: rulebook 1.3
- V34 [OK] Odoo chain and hard lock parity; Zoho direct filing; Keka re-export;
  Wafeq no webhooks (S 705 to 714)  Checked in: note 2 section 0, matrix; note 1
  line 132
- V35 [OK labels; verdicts breach the rule (F15)] Evidence labels per item (A
  216 to 236)  Checked in: note 2 section 5, note 1 section 6
- V36 [OK (40 IDs match); R28 to R31 and R35 queried (F4, F5)] R01 to R40 listed
  with phases (A 105 to 146)  Checked in: rulebook section 6
- V37 [OK] Claimant, maker and linked users are excluded as approver (S 422 to
  425)  Checked in: `approvals/subjects.ts` `employeeUsers`
- V38 [OK] Audit allowlists are per module files (S 748)  Checked in:
  `audit/allowlist-*.ts`
- V39 [ASSUMED, ABSENT (F13)] Jobs and workers run on a schedule (S 256 to 260,
  271)  Checked in: `jobs/jobs.ts`, `main.ts`
- V40 [WRONG place: hash is in API (F6)] Hash chain in the pure engine (S 122 to
  123) Checked in: `engine/package.json`, `audit/canonical.ts`
- V41 [OK] S, A, D have no line over 80 columns  Checked in: awk on all three

## 6. Recommended changes to the slice plan

Principles: thin vertical slices, backed first; one contract and money
freeze; the demo scene is derived from the same engine, not built first.

### 6.1 New slice A0 (contract, money and spine), S, first

- Migration 1800: widen the approval spine (F1).
- `LedgerMoney` signed type; `Iban` generalised; contract examples
  (F8, F16).
- Account template with typed accounts (F10), tax-code table (moves from
  1807, F20), dimension tables, employee-to-dimension mapping (F7).
- Table adoption map with Plans 12 and 16 (F9).
- `LEDGER_ROUTES` stub in `contract/src/routes.ts`; scan-test directory
  list (F26); `delete-grants` policy decision (F17).

### 6.2 Slice A1: ledger core and payroll to GL, backed (L, split in two)

- A1a: engine core (balance, allocation, canonical string), journals,
  heads, periods with the lock matrix (F6, F12), SoD log, grants, MFA,
  integrity route.
- A1b: posting rules and outbox, scheduler and definer function (F13),
  payroll stream with release tables (F2), `gl_batches` and acknowledgement
  with export scope (F4), exceptions queue, payroll-to-GL tie-out.
- Acceptance: the existing A list plus F2, F4, F6, F12 tests, on real
  PostgreSQL races, with the demo scene reading the same engine.
- This is the bank pilot's minimum: payroll to GL, locked, tied out.

### 6.3 Re-ordered later slices

- B (payables, reading): needs A0 tax codes; build after A1a. Adopt Plan 16
  tables by the adoption map, not new ones.
- C (VAT): add the sub-ledger partial-population block and refusal (F3),
  and the tax-year field (F18). Do not start before A0 settles tax codes.
- E (accruals): wait for A1b; fix names, defaults and statuses (F11).
- D (reports, close, pack): after A1b, C and E. Do not run in parallel
  with them.
- F (e-invoicing): split; inbound XML store and "overdue" scope alert move
  to the first wave after A1a (F23); emitting stays ports only.
- G is dissolved: each slice carries its own backed half; the "connect web
  to API" step is per slice behind a flag.
- Books mode, budgets, receivables, direct filing: keep "later".

### 6.4 Coordinator list (shared files, corrected)

Add `contract/src/routes.ts`, `contract/src/approvals.ts`,
`api/src/approvals/*`, `api/src/payroll/pay-runs.ts`,
`api/src/expenses/reimburse.ts`, the `employees` and `departments`
migrations, `packages/demo-data/src/index.ts`, `tests/conformance.test.ts`,
`tests/leak.test.ts`, `tests/delete-grants.test.ts` and
`engine/tests/no-tax-figures.test.ts`. Fix the path at S 747.

## 7. Before wave 1: minimum edits to the spec

1. F1 and F2: rewrite S 411 to 425 and A 33 to 34; add migration 1800.
2. F3: rewrite S 352 to 353 and Slice C acceptance.
3. F4 and F5: re-label R28 to R31, add export scope, change R35.
4. F6: add the seal, hash the sealed detail.
5. F8: define `LedgerMoney` before the contract freeze.
6. F9: write the adoption map.
7. F10 and F11: correct the chart, the disposal and clawback rows, the
   function name and the accrual default.
8. F13: add the job and enumeration design.
9. F15: correct section 5 and Appendix E.
10. F14, F25, F26: quick text fixes.
11. F33: list the tenant-configuration settings and the pack path; make
    the tenant-configuration spec a prerequisite of A0.

## 8. Wording check (rule 7)

- "Compliant", "certified", "approved by the FTA": none in product text;
  the only hits are bans (S 804, 932) and the word "certified" for
  translation (S 395 to 396) and CT statements (S 923). Pass.
- "Ready to file": banned at S 932, used as "filing-ready" at S 346.
  Fail, minor (F26).
- Penalty figures: none stated. S 346 to 350 point to Cabinet Decision 129
  of 2025 only as an unread instrument. Pass.
- Invented law: S 595 to 603 is cautious; S 628 to 633 is wrong by
  omission (F14). Competitor claims at S 712 and S 713 lack evidence
  (F15).
- Competitor names: confined to S, A and D (S 17 to 19 allows this). Pass.
