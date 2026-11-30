# Task 33: API completion for people and books (30 Nov 2026)

Branch claude/build-api-people-ledger. API, contract, engine and a little
web. Headline figures unchanged (leaver settlement 191,702.27; the
settlement golden tests pass equal to the demo). Nothing is deployed.

## Built, by group

### A. Exit settlement API (migration 2110)
- Exact leave share: `exits/leave-inputs.ts` uses the pay run's own
  `unusedLeaveOf`; `leave.accrued` precedes `leave.pay` in the trace. An
  entered day count that differs from the records is refused
  (VALIDATION_FAILED, `unusedLeaveDays:differsFromRecords`); with neither,
  SETTLEMENT_INPUT_REQUIRED.
- Service of 6 to 12 months (Art 29(1)(b), quoted in docs/research/
  2026-11-26-labour-law-primary.md) is derived by the engine at 24 days a
  year pro rata from the month after joining (our reading of the month
  convention). Six months or less stays asked for. This also applies to the
  pay run.
- Exit policy and notice override on the API (module `exits` of
  `tenant_module_settings`): getExitPolicy, putExitPolicy,
  putExitNoticeOverride (owner, hr; audited). Recorded on each settlement;
  they move no figure.
- Visa-cancellation lock as a server rule: `exit_settlement_signatures`
  table, routes to read, record and undo a signature; finishing the visa
  task or closing the exit gives 409 SETTLEMENT_NOT_SIGNED until a live
  signature covers the current settlement version.
- Open: the web does not read these routes; `serviceUnpaidLeaveDays` entered
  by hand still stands (the run refuses a differing one): owner may want the
  exit to refuse too. The step is found by its title, so a renamed template
  step loses the lock.

### B. Warnings API (migrations 2115 to 2117)
Engine `warnings.ts` (window, justification drop, ladder, 30 and 60 day
clocks, sanction check, bilingual letter). 16 contract routes, cases,
events, sanctions, settings, and the day-justification store that feeds
the counts. Suspension maximum 14 days quoted from Art 39(1)(d); the
deduction cap is asked for (the repo's texts conflict): HR enters it with
who and when, and without it the case shows Not computed with the reason.
No amount is ever computed. Dismissal is recorded and starts no exit.
Loss of raise and promotion are not built. Letter PDF and web wiring: open.

### C. Expense claims reach the API ledger (migrations 2120 to 2123)
Events expense-claim, expense-claim-void, expense-paid with the demo's
lines; seven category groups with per-group accounts (manage-coa, audited);
idempotent top-up of the 15 accounts for copied charts; claim repayments.
The file seam (`repayClaimsViaFile`, `matchClaimsStatementLine`) is for the
pay-file owner (build-api-pay); `file-clearing.ts` is untouched. Spec:
docs/specs/2026-11-30-expense-claims-ledger-seam.md.
Owner decision pending: accounts 5510 and 5520 had no corporate tax tag and
broke every ledger test; set to `not-applicable`.

### D. Hiring requisition API (migrations 2125, 2126)
Allowance breakdown, years, nationality, reason, urgency, grade, job
description lists on the API; chains `hr-only` (API default), `hr-gm`,
`hr-finance-gm`; Finance seat needs an active finance approve grant; each
step a different person. Web hirepol offers the one-step chain with Arabic.
e2e hiring-req has a third test and passes.

### E. Payables, month end, e-invoicing (migrations 2130, 2131)
Ageing, supplier IBAN mod-97 (23 characters), supplier threshold test (no
figure ships: "not computed" until the company enters its own), field
reviews, XML on payables files, month-end blocked-reason codes with English
and Arabic text, real-PostgreSQL race tests, flag masking decision
(docs/decisions/2026-11-30-month-end-flags.md), e-invoicing readiness
storage and route (no authority claim). Notes: docs/decisions/
2026-11-30-payables-gaps.md. The web e-invoice screen is not wired.

### F. PRO share portal (migration 2140)
Cases, links with a 32-byte token stored only as a SHA-256 hash, expiry,
revoke, per-IP and per-link rate limits, invoice matching (different total,
duplicate, different from payment), audit. 10 routes (3 public). Real
PostgreSQL tests.

### G. "Clocked in" wording
Seven API and contract strings now use Log wording; identifiers unchanged.
Left for the web session: apps/web/src/i18n/en/wfh.ts and
time/uiWords.ts still say clocked in (with Arabic pairs).

## Integration fixes by the controller
Error texts (en, ar) for 11 new codes; BI and warnings and device routes
added to the leak test's own-suite set; a BI conformance flow; the
chart-template test constants updated for finance-a's accounts.

## Not done (needs an owner or another session)
Web wiring of the new routes; warnings letter PDF; loss of raise and
promotion sanctions; the deduction cap number; Arabic texts need native
review.

## Checks on the final tree
- `pnpm lines`, `pnpm -r typecheck`: clean.
- API suite: all files pass after the fixes (real PostgreSQL included);
  contract 217 pass. Web unit tests: only the ui-conformance ratchet (3,
  known) failed in the last full run; the other two (group-tabs, tenant
  inline) were fixed or pass alone.
- Engine: 3 failures in files this task did not touch
  (`connectors/dynamics.ts` wording and clock use; pension proration
  "Not computed").
- Shard `pay`: 76 passed, 1 failed (`pay-chain.spec.ts`: "Waiting for
  Finance" matches two elements). Shard `golden`: 2 failed, the demo text
  now shows new lines from other modules (recognition wall, nine-box,
  Bradford score, WFH agent, "All 13 priorities"). Neither area was
  edited by this task; not proven against the base commit. Needs the
  controller's wording-only golden update with figure proof.

## Merge of waves 7 and 8 (controller's request)
Merged origin/claude/integration-wave7 and then wave8; conflicts were
shared lists only (kept both sides). Wave7 held two migrations numbered
2094, which broke every API test: `2094_ext_code_validate.sql` is renumbered
`2097_ext_code_validate.sql` (nothing deployed). My migrations: 2110, 2115
to 2117, 2120 to 2123, 2125, 2126, 2130, 2131, 2140.

Counts on the merged tree (API: 2376 pass; contract 281 of 282; engine
1671 of 1675; web unit 5666 of 5681). Red and NOT in files of this task:
`matchDevicePunch` flow (device attendance), `bi_dataset_allow` delete
grant (BI), pg pool-leak count (load sensitive), WPS wording (ILOE note),
engine `purity` and `payroll-contrib-proration`, contract
`listStaffingFlags` example, web arabic parity, intranet, second-step and
hire-cost strings, dashboards, home-board, setup-home, group-tabs, ui
conformance (3 known).

## Decisions taken
- Six routes of mine are listed as reviewed, not step-up guarded, in
  second-step-routes.test.ts: they record data or mappings and move no
  money (audited, role checked).
- 5510 and 5520 corporate-tax tag: wave7's `deductible` kept.
- My hiring one-step "what next" wording in RequestRecord.tsx was dropped in
  the merge in favour of wave7's translated version; the one-step chain
  still works (its sign-off text uses the generic next step).
- The deduction cap in warnings stays "asked for" (conflicting texts).
