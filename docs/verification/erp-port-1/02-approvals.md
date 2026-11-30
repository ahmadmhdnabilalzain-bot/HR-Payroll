# Item 2: richer approval chains (engine `approvalflow`)

## What was ported

ERP file to MubinFlow file, all under `packages/engine/src/approvalflow/`
(area name for the subpath export: `approvalflow`, already in
`package.json`):

| ERP | MubinFlow |
| --- | --- |
| `field-conditions.ts` | `fields.ts` |
| `delegation-rules.ts` | `delegation.ts` |
| `fallback-chain.ts` | `fallback.ts` |
| `bulk-rules.ts` | `bulk.ts` |
| `chain.ts` | `chain.ts` |
| `routing.ts` | `routing.ts` |
| `sub-chains.ts` | `subchains.ts` |
| `expression.ts` | `expression.ts` (data tree, never run as code) |

New in the port: `rules.ts` (reads the rule pack), `ruleset.ts` (the stored
JSON shape, `parseRuleSet` checks before saving, `readRuleSet` never
throws), `plan.ts` (pick the rule that covers a document and route its
levels), `words.ts` and `messages.ts` (EN and AR), `types.ts`, `index.ts`.

Changes made while porting: money is `Fils` bigint (amount conditions and
level bands are fils; the two rates are basis points; stored rule sets carry
fils as digit strings); dates are ISO text, not `Date`; every user-visible
sentence became a stable code plus string params (`Problem`, or an
`EngineError` whose code is the problem code), worded in `messages.ts`;
routed level labels ("2 up", "no manager on record") are notes on the level,
not English strings; no zod (hand-written checks with codes); the ERP's
`localeCompare` became code-unit comparison so results do not depend on a
locale.

## Rule pack

`packages/engine/src/rules/approvalflow-pack.ts`, pack id `approvalflow`,
version `2026-01-01`, all `convention`, source `ENGINE_CONVENTION` (no new
source id): `maxDelegationDays` (180), `neverBulkSubjects` (payment-batch,
period-close, rule-change, gl-release, supplier-change, tax-decision),
`builtInFallback` (`line-manager>hr,user>hr,hr>owner`). Pure tuning limits
(nesting depth 3, 40 nodes, 6 branches, 6 steps, walk of 12, 20 rules, 10
levels, 200 ticked) are named constants marked as tuning.

## Skipped, and why

- `conditions.ts`, `eligibility.ts`, `link-rules.ts`, `context-lookups.ts`
  and their tests (the `chooseIdentity`, approval link, rule-condition and
  "lookups cover every document type" tests in `chain.test.ts`,
  `routing-rules.test.ts`, `expression.test.ts`): not in this item's file
  list and tied to the ERP's document model. Their ideas that matter here
  (rule ordering) are covered by `plan.ts` and its tests.
- `STEP_UP_TYPES` of `bulk-rules.ts`: MubinFlow already has its own step-up
  (`mfaToDecide` per subject type).
- Per-person approval limits (`limitOf`): the engine supports "up to the
  manager whose limit covers it", but MubinFlow has no limit data, so the
  adapter passes none and such a level takes its role fallback.

## The adapter (wiring)

New files in `packages/api/src/approvals/`:

- `rich-chain.ts`: `richSteps(ctx, input)`. Only when the company policy
  "richer approval chains" is on AND a rule set is stored for the subject
  type AND a rule covers the document does it return steps; otherwise it
  returns `undefined` and today's tier chain runs. It builds the reporting
  line from `employees.manager_id`, reads the department of the claimant,
  asks the engine for the chain, finds eligible people (never the
  excluded: claimant, submitter, makers), walks the fallback chain when a
  level has nobody, and adds delegates. Parallel branches become
  consecutive steps (stricter, never looser; the step table has one live
  step). A step with cover is a named (`user`) step so the delegate is not
  turned away by the role check.
- `rich-chain-store.ts`: reads and audited writes: `richChainsOn`,
  `loadRuleSet`, `loadDelegations`, `setRichChains`, `putRuleSet`,
  `addDelegation`, `revokeDelegation`. Rule sets may name only roles a step
  can express (`owner`, `hr`) or named people.
- `rich-bulk.ts`: `bulkEligibility(ctx, handlers, ids)`: which ticked
  requests the bulk limits allow and which are refused by name. It decides
  nothing.

The hook, two small edits in existing files:
`resolve.ts` (optional `rich` on `ResolveInput` and one line,
`if (i.rich !== undefined) return i.rich;` at the top of `resolveChain`),
and `requests.ts` (one import, and `const rich = await richSteps(...)` passed
to `resolveChain`). Default OFF.

Migration (new, needed): `packages/api/migrations/2098_approval_flow.sql`
creates `approval_flow_policy_versions` (insert-only, versioned; no row
means off), `approval_flow_rule_sets` (insert-only per subject type) and
`approval_delegations`, with RLS enabled, forced and a tenant policy, grants
to `payroll_app`.

No contract types were added or changed.

## Tests

- Engine: 75 tests in `packages/engine/tests/approvalflow-chain.test.ts`
  (24), `-expression` (15), `-rules` (29) and `-plan` (7). They translate
  the ERP scenarios one to one where the file was ported, plus fields,
  delegation, sub-chains, rule sets, the pack, and an EN/AR key and
  placeholder parity test.
- API: 13 tests in `packages/api/tests/rich-chain.test.ts`: off by default
  (line-manager chain unchanged), policy on without a rule set, rule set
  with policy off, condition routing and fall-through, manager routing,
  fallback, delegation and revoke, refused rule sets and delegations,
  versions and audit, bulk screening.
- Also run, all green: `approvals-resolve`, `approvals-generalised`,
  `expense-approval-flow`, `approvals`, `rls-coverage`, `rls-catalog`,
  `migrate`, `ledger-contract-pins`.

## For the controller to register

- Audit action types: `approval-flow.policy-set`, `approval-flow.rules-set`,
  `approval-flow.delegation-added`, `approval-flow.delegation-revoked`
  (data keys used are already allowed: `version`, `status`,
  `subjectType`, `count`).
- New tables (RLS covered by the existing gate): the three above.
- Policy name: "richer approval chains", stored as
  `approval_flow_policy_versions.richer_chains`.
- No module id, nav area, state slice or demo-state key.

## Known problem outside this item

At HEAD two migrations share the number 2094
(`2094_bi_dataset_allow.sql` and `2094_ext_code_validate.sql`), so
`migrate()` refuses with `MIGRATION_NUMBER` and every API test that opens a
database fails. To run the API tests I moved one file aside for a few
seconds and put it back; the tree is unchanged. One of the two needs
renumbering (2098 is now taken by this item).

## Not done

- No routes for the policy, rule sets or delegations, and no screen (the
  inbox shows the steps as before, so nothing breaks). The store functions
  are the seam for a settings page; Owner-with-MFA gating belongs to the
  route.
- Parallel branches are flattened to sequence (see above).
- Expression facts the host supplies today: amount, document date,
  department of the claimant. Other list fields (cost centre, party,
  project, position, grade) and budget status are in the engine but the
  adapter does not fill them yet.
- Arabic strings are marked for native review.
