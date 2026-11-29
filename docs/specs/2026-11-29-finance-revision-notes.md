# Finance spec revision: notes

Date: 29 Nov 2026. Docs only. No product code was written or changed.
Revises: `2026-11-29-finance-bookkeeping.md` (S), its appendix (A) and
`docs/decisions/2026-11-29-ledger.md` (D), against the independent review
`2026-11-29-finance-review.md`, applying the advisor's rulings. The spec's
own section "Changes since review" maps each finding to its edit. This
file holds the evidence: what was reproduced in the code before editing,
what could not be, and the branch survey that fixes table ownership.

Method. Every cited code fact was re-read in this worktree (HEAD of
`worktree-agent-...`, a merge of the session branch) before any edit.
`git fetch origin` was run first. The eight `claude/wip-api-plan-*`
branches share no merge base with HEAD (unrelated histories), so
"ahead of HEAD" below is a tree comparison of
`packages/api/migrations`, not a commit count.

## 1. Branch survey: what each branch adds ahead of HEAD

Migrations present on the branch and absent from HEAD, with the tables
they create or alter.

- api-plan-7: none (070 to 076 are already in HEAD).
- api-plan-9: none (901 to 908 are already in HEAD).
- api-plan-10: 1001 to 1010. rating_scales, talent_settings, skills,
  employee_skills, succession_plans, kpis, kpi_readings, objectives,
  appraisal_cycles, appraisals, appraisal_reviews, appraisal_peers,
  bonus_plans, bonus_proposals, courses, certifications,
  training_assignments, training_requirements, kudos, kudos_recipients,
  surveys, survey_invitees, survey_participation, survey_responses.
  Alters `appraisals` (+4 columns: final_rating, final_reason_enc,
  final_set_at, final_set_by) and `succession_plans` (+candidates_enc).
- api-plan-11: 1101 to 1108. contract_salaries, gate_acknowledgements,
  filings, payslip_seals, verification_keys, pay_run_corrections,
  report_definitions, report_exports, report_schedules, evidence_items,
  readiness_confirmations, inspection_packs. Alters `pay_runs` (+kind,
  +corrects_run_id), `payslips` (+superseded_by), both approval CHECKs and
  `claimant_employee_id` (1104), `files` mime and size CHECKs (1105).
- api-plan-12: 1201 to 1208. tax_profiles, tax_categories, vat_documents,
  employee_expense_vat, vat_returns, ct_worksheets, einvoicing_readiness,
  einvoices, einvoice_sends, einvoice_cursor (1208 is an index).
- api-plan-13: 1316. sso_start_counters.
- api-plan-14: 1401 to 1406. meeting_settings, meetings,
  meeting_participants, meeting_joins, meeting_consents,
  meeting_recordings, meeting_transcripts, meeting_summaries,
  meeting_action_items.
- api-plan-17: 1701 to 1705. import_batches, import_rows, parallel_runs,
  intranet_posts, intranet_pages, intranet_page_versions,
  intranet_settings, directory_prefs, chat_channels, chat_events,
  chat_heads, chat_members, chat_messages, chat_reports, chat_settings.
  Alters `employees`, `attendance`, `leave_adjustments`
  (+import_batch_id).

Findings that decide the finance spec.

- Plan 12 is built on `api-plan-12` (code in `packages/api/src/tax`,
  `einvoicing`, 40 routes, its own build report, "all 40 VAT routes are
  served", stopped before a full rerun after re-review fixes). The spec's
  "Plan 12: not built, no 12xx" was true of this branch only (review F9).
- Plan 11 (built, unmerged) already widens the approval spine in 1104:
  it adds `pay-run-correction` and drops NOT NULL on
  `claimant_employee_id`. A0 must subsume it (spec 3.11).
- Plan 11 1104 also adds `pay_runs.kind` (`regular`, `correction`), so the
  payroll stream must name correction runs (spec Appendix B).
- Plan 11 1105 widens `files_mime_check` (adds csv, zip) and the size cap.
  Finance needs XML too (spec 3.15, 1809): 1809 lists the union and a
  test pins it. Same merge-order rule as 1104 against 1800: 1105 must be
  merged before 1809 is applied on a deployed database, or a
  later-arriving 1105 would re-narrow the list.
- Plan 16 has no branch: plan text only (`1601` to `1610`, tables listed
  in Appendix D2). Plans 15 and 16 are plan text; nothing is built.
- Numbers: no branch and no HEAD file uses 1800 to 1819 or 2001 to 2012.
  Two branch files fall outside the ranges the tenant-configuration spec
  lists: `1010_seal_succession.sql` (Plan 10 range is 1001 to 1009) and
  `1316_sso_start_counters.sql` (Plan 13 range is 1301 to 1315). The
  tenant-configuration spec (section 4.3) still says finance uses
  "1801 to 1814"; finance now uses 1800 to 1814. That spec was not edited
  (out of scope): the coordinator should correct it.
- Merge order rule (from `db/migrate.ts`: unapplied files run in numeric
  order, applied ones are skipped): a lower number that arrives after a
  higher one has run would still be applied later. So 1104 must be
  merged before 1800 is applied on any deployed database, or 1104 must
  lose its constraint changes. Written into spec 3.11.

## 2. Table and migration ownership (decides review F9)

The single owner list is Appendix D2 of the spec. Summary.

- Plan 6 (HEAD) owns approvals and expenses; Plan 7 owns `files`.
- Plan 11 owns pay-run corrections, evidence, report exports.
- Plan 12 owns `tax_categories`, `vat_documents`, `vat_returns`,
  `ct_worksheets`, `einvoices` and its readiness, send and cursor tables.
  The spec's "supersede the VAT ledger" and its tables `vat_returns` (1807)
  and `einvoice_inbound` (1811) are removed. Plan 12 is adopted as built.
- Plan 16 owns suppliers, purchasing, bills, payment batches, budgets and
  the accounting-export adapter (1601 to 1604, 1606, 1610). The finance
  spec's `suppliers`, `bills`, `bill_lines`, `bill_files` (1806) and
  `budgets` (1813) are removed. Finance adds child tables only.
- Tenant configuration owns profile, pack, module settings and role grants
  (2001 to 2012). The finance `settings` table is renamed `ledger_settings`
  (Plan 16 has `finance_settings`).
- Finance owns 1800 to 1814 (Appendix D1) and requests 1815 to 1819 as
  a reserve.

## 3. Facts reproduced before editing

Each was read in the code in this worktree on 29 Nov 2026.

1. `packages/api/migrations/601_approvals.sql` lines 8 and 21:
   `subject_type ... CHECK (subject_type IN ('expense-claim'))` on both
   `approval_chains` and `approval_requests`; line 28
   `claimant_employee_id uuid NOT NULL`. (Review said lines 8 and 19; the
   second is line 21. Content confirmed.)
2. `packages/contract/src/approvals.ts` line 8:
   `SubjectType = z.enum(["expense-claim"])`.
3. `packages/api/src/approvals/subjects.ts`: `SubjectFacts` requires
   `claimantEmployeeId: string` (line 8) and `total: Fils` (line 15).
4. `packages/contract/src/primitives.ts` line 10:
   `Money = ^\d{1,9}\.\d{2}$`; line 12 `MONEY_MAX_FILS = 99_999_999_999n`;
   line 17 `Iban = ^AE\d{21}$`. `packages/api/src/db/money.ts` `toMoney`
   throws `NEGATIVE_AMOUNT` (line 11). `SignedMoney` exists nowhere
   (`grep -rn SignedMoney packages` finds nothing).
5. `computeGratuity` exists nowhere; `calculateGratuity` is in
   `packages/engine/src/gratuity.ts` line 174; GCC nationals go through
   `refuseGccNational` (line 76) and throw. Pack
   `packages/engine/src/rules/gratuity-pack.ts`: `minServiceYears` 1
   (official), `capYearsOfWage` 2 (official), `dailyWageDivisor` 30 and
   `partYearProRata` true (both `secondary`), `leavePayDivisor` 30 and
   `monthsPerYear`, `yearDayCount` (`convention`).
6. `packages/contract/src/routes.ts` line 29: `ROUTE_GROUPS` is
   `[CORE_ROUTES, HR_ROUTES, DOCUMENT_ROUTES, TIME_ROUTES,
   CHANNEL_ROUTES]` on HEAD. No `packages/api/src/routes/index` exists.
   (On `api-plan-12` the list is `[CORE, HR, VAT]`.)
7. `packages/api/migrations/007_payroll.sql`: `pay_runs.status` allows
   only `draft`, `approved`, `void` (line 11); trigger
   `pay_runs_draft_only` (line 30) blocks updates once not draft.
   `approvePayRun` (`payroll/pay-runs.ts` line 194) requires the draft
   state and a creator who is not the approver; the route
   (`contract/src/routes-pay.ts` line 40) is `OWNER` with `mfa: true`. It
   does not use the approval spine.
8. `packages/api/migrations/002_audit.sql` lines 48 and 49: `audit_events`
   is SELECT, INSERT only; `audit_heads` has UPDATE (so a head can be
   rewound by the app role; same accepted risk is recorded for
   `ledger_heads`).
9. `packages/api/src/audit/canonical.ts` holds `canonicalJson` (line 24)
   and `sha256Hex` (line 44) on `node:crypto`; `packages/engine` has a
   single dependency, `zod` (`engine/package.json`).
10. `packages/demo-data/src/wpe-erp.ts` line 65 is the demo chart; code
    2120 "Staff loans receivable" is typed `liability` (line 75); line 85
    maps `loan` to 2120. `apps/web/src/setup/erp/source.ts` is the loader.
11. `packages/demo-data/src/recon-match.ts` line 29 `ResolutionKind`:
    `bank-charge`, `not-payroll`, `bank-fee`, `ignore-duplicate`, `carry`,
    `raised`, `reissue`, `hold`, `manual`.
12. `packages/api/migrations/070_files.sql` line 11: mime allows PDF, PNG,
    JPEG only; `attached_to` is write-once; no page-count column.
13. `packages/api/src/jobs/jobs.ts`: `JOBS` run once per `main.ts jobs`
    call; the comment says none is set up (Ruling 3).
14. `packages/api/migrations/005_people.sql`: `employees` has
    `department_id` only; no branch or cost-centre column exists.
15. `packages/api/migrations/1309_api_keys.sql` line 5: `users.kind` is
    `human` or `service`.
16. `packages/engine/src/rules/vat-pack.ts`: `standardRateBps` 500 is
    `secondary` (guide example); `vatMismatchToleranceFils` 1 is
    `convention`. `vatOnNet` (`tax/vat-line.ts`) rounds one amount.
17. `packages/engine/tests/no-tax-figures.test.ts`: bans `recoverable`
    (line 32); `PRODUCT_DIRS` (line 12) are `api/src/tax`,
    `api/src/einvoicing`, contract tax and einvoicing folders only. It
    does not scan `engine/src` or `src/ledger`.
18. `packages/api/src/crypto/keyring.ts` header: AAD is
    `<companyId>:<table>:<column>:<rowId>`; one data key per company.
19. `packages/api/tests/delete-grants.test.ts` pins the DELETE grants of
    `payroll_app` to `wfh_activity_minutes`, `wfh_location_samples`,
    `wfh_pauses`.
20. Engine functions exist: `vatOnNet`, `checkDocumentVat`
    (`tax/vat-line.ts`), `computeVat201` (`tax/vat201.ts`),
    `computeCorporateTax`, `einvoicingDeadlines`, `tinFromTrn`,
    `participantIdFor` (`tax/einvoicing.ts`), `accruedHalves` and
    `balanceHalves` (`time/leave-accrual.ts`).
21. Test files named by the review exist: `tests/conformance.test.ts`,
    `leak.test.ts`, `rls-catalog.test.ts`, `delete-grants.test.ts`,
    `migrate-upgrade.integration.test.ts`; helpers `pg-concurrency*.ts`.
22. Browser who-signs table: `packages/demo-data/src/wpf-signing.ts`
    `WHO_SIGNS` rows (`type`, `steps[{role, turnaroundDays, onlyAbove}]`,
    `owner`, `informed`, `slaDays`); roles `hr, hr-officer, gm, deputy,
    line-manager, it, it-officer`; `DELEGATE_OF`; `NO_PAY_ROLES`. Only the
    `expense` row has an API subject.
23. Approval spine on `api-plan-11` (1104): see section 1.
24. Plan 12 migrations: `vat_returns` (1204) and `tax_categories` (1201,
    treatment CHECK has no `undetermined` or `import`), `vat_documents`
    source CHECK allows `manual`, `expense-claim`, `einvoice-sent`,
    `einvoice-received` only.

## 4. Facts I could not reproduce

- Branch and cost-centre tables in the tenant-configuration migrations.
  The ruling says branch and cost centre come from 2001 to 2012. Those
  twelve numbers hold profile, config versions, module settings, pack
  reviews, onboarding, brand asset kind, role grants, sandboxes, guards,
  backfill and two reserved slots (2011, 2012: "module-flag and retention
  follow-ups"). None creates a branch, cost centre or
  employee-assignment table. The spec therefore records it as a
  prerequisite owned by tenant configuration, number not yet assigned
  (suggest 2013: that spec lists 2013 to 2019 as free, and 2011 and 2012
  are reserved there), and says A1b's dimensioned payroll posting is not ready
  until it exists. Until then payroll posts by department (which exists).
- A "boot check" for hosting region: the ruling says delete the region
  test, so nothing was looked for; region is marked "not built".
- The finance rulebook's article texts (Art 30(6), Decision 13 numbers,
  ER 55) were not re-fetched; only the rulebook file in this repo was
  re-read (line 165 reads Art 30(6)(a) as "A Bank"; the review's reading
  of 30(6)(b) is not settled here, per the ruling).
- Real-PostgreSQL behaviour of the proposed seal trigger (transaction id
  check) was not run; it is a design statement, to be proven by the A1a
  race suite.
- The shape of `tenant_role_grants` (2007). The tenant-configuration spec
  names the table and nothing more (grep finds only its name in the
  migration list and the data-model list). The statement that it does not
  overlap `finance_grants` is a design intent, not a reproduced fact.
- Art 8.2. The review says "revisit if a client reads Art 8.2" without
  naming the instrument. The rulebook (line 189) has Art 8.2 of the CBUAE
  Outsourcing Regulation for Banks: activities not normally permitted to
  be outsourced (senior management oversight, risk management,
  compliance, internal audit, treasury and credit). The decision uses that
  reading; the review's intent is inferred.
- The review's lines "S 183" and similar refer to the pre-edit files; they
  were matched by content, not by number.

## 5. Open items passed to the advisor or owner

- F14 (Corporate Tax Art 30(6) and an insurer) and the e-invoicing date
  for the 50m band are not settled. Spec text says "flag only, not
  computed". Register rows to be added to `docs/legal/register.md`
  (suggested ids LF01 for Art 30(6) and an insurer, LF02 for the
  e-invoicing dates); that file was not edited.
- F3 does not say how reverse-charge (Box 3) is treated in sub-ledger
  mode. The spec records reverse-charge lines in the analysis and
  computes no box; the advisor should confirm.
- Whether Plan 11 merges before 1800 (merge-order rule above).
- Plan 12 must merge before slice B (Plan 16's `bills` reference
  `tax_categories` and `vat_documents`; B2 matches through `einvoices`).
- Plan 11 1105 must merge before 1809 (mime list), as 1104 before 1800.
- The 1815 to 1819 reserve requested from the coordinator.
- The tenant-configuration spec's stale "1801 to 1814 (finance)" and its
  missing branch, cost-centre and assignment tables (prerequisite, suggested
  number 2013).
- The reading of "Art 8.2" in the decision (see section 4).
