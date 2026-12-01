# claude/c1-talent: closer report, 1 Dec 2026

Branch head at writing: 2ae2cdd4 (this report is committed on top of it).
Repository: github.com/ahmadmhdnabilalzain-bot/HR-Payroll (the push
printed a notice that the repository has moved to MubinFlow; the push
succeeded to the configured origin. Someone should confirm which
repository holds the branch.)

## Verdict

NOT ready to merge. Open items are listed at the end. The default demo is
not byte-identical to before the branch: the golden walk adds the new
Setup switch rows for hr and gm.

## Features on the branch

Succession and talent pools (pre-branch, live by default; commit b27cea33
was the pre-branch base):
- Succession pages (map, role, person, report) and talent pools: ON by
  default. Pools are HR and GM only, as before.

Succession and pool extras (new on this branch, switch `succext`, OFF by
default):
- Impact of loss per critical role; development action and due date per
  successor; readiness band "Emergency cover"; bench strength by
  department (map, report, PDF); nine-box placement on successor rows;
  pool review date with overdue flag; requisition pool suggestions
  (ReqPool.tsx, match.ts). With the switch off the pre-branch text and
  data are kept (SEED_BASE replays with no extra keys).
- Commit d7cd36e7 (plus earlier ff6be606 and 7085a35f history).

Development plans (new, switch `devplan`, OFF by default):
- Goals, competencies, dated actions, check-ins, manager and employee
  sign-off, PDF. Routes #/talent-devplan/list and
  #/talent-devplan/person/<id>. Links on appraisal Result and lattice
  Lattice render nothing while off.
- Seats: HR, GM, manager, employee (plan access in devplan/model.ts
  `seatMayOpen`); chairman and auditor refused by URL (commit c0a20029).
- Demo connector labels: the new seed provider reads "Demo learning
  centre (Demo connector)" (commit 28bd6c1c).

Pre-branch and unchanged on by default: assess, verify, payprop.

## Switches and defaults

| Switch | Default | Covers |
|---|---|---|
| succession | ON | succession and pools (pre-branch) |
| succext | OFF | new succession and pool extras |
| devplan | OFF | development plans |
| assess, verify, payprop | ON | pre-branch, unchanged |

Switch file: apps/web/src/talentx/switch/mirror.ts.

## Gates (exact counts, this checkout)

- pnpm -r typecheck: exit 0 (after fixing optional-field type errors in
  two succession test files, commit a3f1c6ee).
- pnpm lines: "line length ok (max 80)" (after one wrap, commit 2ae2cdd4).
- Engine unit suite (pnpm test in packages/engine): 119 files, 1718
  tests passed, 0 failed.
- Web unit suite (apps/web, npx vitest run tests/unit): 596 files, 7232
  tests passed, 1 skipped, 0 failed. The skip is a conditional
  `it.skip` in builder-words.test.ts (pre-existing). Run before the last
  two test-only edits; those edits changed no assertion.
- Talent specs, desktop and phone, switches ON (E2E_BASE_URL on own
  preview port 4411, workers=1, trace off): talentx-switch, succession,
  devplan, assess, verify, payprop: 62 passed, 0 failed, 0 skipped (31
  desktop, 31 phone). Earlier phone skips were removed; no assertion
  weakened.
- Shard golden (desktop): hr and gm FAILED. Text diff per role:
  removed 0 lines; added 5 lines (the two new switch rows, their
  descriptions, and the "Switch on" label). Figure lines unchanged
  (no removed line). The controller's ruling allows only the feature's
  own Setup row and switch screen as new text while switched off; these
  5 lines are exactly that. Golden files NOT edited.
- Shard leak-bank-hidden: 14 passed, 0 failed.
- Shard people (desktop and phone): 321 passed, 55 skipped, 0 failed.
  The 55 skips are the existing phone skips in other specs, not in the
  talent specs.
- Shard blank-ratchet (desktop): TIMED OUT at the 40 minute shard limit:
  250 passed, 2 did not run. NOT a pass; rerun needed.

## Security (item 3)

- Devplan: refusal by URL for IT, chairman, auditor, non-report manager
  and employee on another's plan; switch-off checks; mutation check
  failed 16 of 21 tests when the guard was relaxed (talentx-devplan-
  security.test.tsx).
- Succession extras: HR and GM only, as before. Test coverage of the
  extras' refusal by URL is in talentx-succession unit tests; no separate
  mutation proof was run for succession.

## Leak routes (item 4)

- Succession person, role and pool pages are on by default, but live in
  e2e/leak-routes.s (switched-on list) because moving them to .d would
  change the golden walk. The .s succession file lists every seat, while
  the page is HR and GM only; the generated list is pinned by a unit
  test, so it was not trimmed.
- Devplan routes: leak-routes.s/talentx-devplan.json; seats are the four
  the code allows (HR, GM, manager, employee).

## Money (item 4)

- No pay rendering in talentx/succession or talentx/devplan (read-only
  check). Pre-branch verify and assess text is unchanged.

## Words (item 5)

- No "approved" or "approval" in user-visible text (only in rule
  comments). British spelling checked; no competitor names.
- NOT DONE: pre-branch verify text reads "Demo provider" (verify/words.ts,
  model.ts; present in the hr and gm goldens). The brief requires "Demo
  connector". Changing it moves golden lines, which needs the
  controller's golden regeneration. Left as is pending a decision.
- "Education certificate" (verify/model.ts:33-34) is a document type,
  not a compliance claim; left as is.

## Not done / open

1. Blank-ratchet shard not green (timeout, 2 not run). Rerun needed.
2. Golden: 5 added lines per role (new switch rows, Setup only). The
   controller regenerates with figure proof.
3. Pre-branch "Demo provider" labels in verify (see Words).
4. Succession extras: no Playwright run with succext ON on phone and
   desktop beyond the talentx-succession spec (which passed in the 62).
5. Nine-box: linked from review360, not built here.
6. Background verification and job board rows are out of scope.
7. Confirm the repository location (moved to MubinFlow).
