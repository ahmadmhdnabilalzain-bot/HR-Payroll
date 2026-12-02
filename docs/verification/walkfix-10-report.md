STATUS: NOT DONE: undo and the config-versions scope are done, but Setup saves on connections, signing, access review and the intel module flag still write no version, the intel flag audit is still written by the component, and the golden shard was not run.

# walkfix-10: Setup changes are recorded and findable

Branch: claude/walkfix-10-setup-record (from c85585e). Commits: 838f7a4
(first pass), 5a523e1 (report), e12370d (controller follow-up).

## 1. Facts (step 1)

Reproduced on a fresh build, HR seat, Setup > Leave policies > Annual leave
> Edit > 31 > Save (before the change):

- The toast said "Annual leave set to 31 days ... October does not change.
  Undo", with no link. The inline status said "Saved".
- Save path: `setup/rules/RuleSettings.tsx` `onSave` dispatched `rule-edit`
  (`setup/rules/state.ts`). Nothing else.
- Audit: `demo/audit-actions.ts` wrote `setup.rule-changed`, "<who> changed a
  rule: Annual leave set to 31 days." The line existed. Searching "leave" on
  `#/reports/audit` finds it. It sat at the bottom of an oldest-first trail.
- Versions: no action wrote a configuration version. `#/config-versions` read
  the static seed (`config-versions/seed.ts`): five versions, newest dated
  2 November 2026.
- The 2 November date was a seed mistake: the demo day is 27 October 2026
  and the row was not labelled as scheduled. Now 27 October 2026.

Setup save kinds (read-only trace, then checked):

| Kind | Save | Action | Audit line | Version now |
|---|---|---|---|---|
| Pay setting (overtime uplift) | Pay rules (RuleSettings) | rule-edit / rule-undo | setup.rule-changed / setup.rule-change-undone | yes |
| Working hours (normal day) | Working hours (RuleSettings) | rule-edit / rule-undo | same | yes |
| Holiday pay | Holidays (RuleSettings) | rule-edit / rule-undo | same | yes |
| Leave policy | Leave policies (RuleSettings) | rule-edit / rule-undo | same | yes |
| Pay connection setting | Connect / ERP | connect-edit / connect-undo | setup.connection-changed / -undone | no (audit only) |
| Approval chain (who signs) | Signing, WhoSigns | signing-edit / signing-undo | setup.who-signs-changed / -undone | no (audit only) |
| Access review sign-off | Access, Review | access-signoff / access-unsign | access.review-signed-off / -sign-off-undone | no (audit only) |
| Privacy removal on request | Privacy, Removal | removal (policy-ask, policy-decide, step, anonymise) | setup.removal-*, setup.person-anonymised, from setup/privacy/removal-audit.ts | no (audit only) |
| Feature switch (intel people module) | Intel people settings | flag, then the component appends its line | setup.intel-module (component, see below) | no (audit only) |
| Shift / schedule | no Setup save | - | - | - |
| Holiday dates | read only | - | - | - |

Correction to the first pass: privacy removal does have an audit line. It
is written by the setup/privacy module (`removal-audit.ts`, registered at
`setup/privacy/module.ts:45`). The line names the request id and never the
removed data. The first pass said "NONE found"; that was wrong.

## 2. What changed (file:line)

- `apps/web/src/setup/record/record.ts` (new): `SETUP_SAVE_TYPES` (nine
  types, section 4); `recordSetting` (adds one version through
  `appendVersion`; a secret value is stored as "changed"); `versionsOf(seed,
  edits)`: a pure replay of the recorded rule edits in order. An edit adds a
  version with its value. An undo adds a version with the value then in force
  (the law's own, "default", when none), reason "Undone: <what>", by the person
  who undid it. A step that changes nothing adds no version.
- Versions are NOT stored: no second list in the store.
- `apps/web/src/config-versions/history.ts` (new): `currentHistory(d, edits)`
  = `versionsOf(seedHistory(...), edits)`.
- `apps/web/src/setup/rules/state.ts`: `RuleEdit` gains `undoneSeq`,
  `undoneBy`, `undoneOn`; `rule-undo` takes `who` and `on`, and takes its place
  in the same counter as edit ids (ordering). No new state key, no new action.
- `apps/web/src/setup/rules/RuleSettings.tsx` `onSave`: builds the new edit,
  replays with it, refuses a save that adds no version, dispatches the single
  `rule-edit`, shows the toast with "Saved as version N. See the change"
  (link to `#/config-versions/N`). Undo dispatches `rule-undo` with who and day.
- `apps/web/src/setup/rules/module.ts`: the `setup-version` entry is removed.
- `apps/web/src/setup/rules/kernel.expect.ts`: removed (no new reducer or key).
- `apps/web/src/demo/audit-coverage.ts`: the `setup-version` exemption is
  removed. No exemption or allow entry was added.
- `apps/web/src/config-versions/ConfigVersionsView.tsx`: reads
  `currentHistory(data, state.ruleEdits)`; adds a link to `#/reports/audit`.
- `apps/web/src/config-versions/seed.ts:51`: "Warnings switched on" dated
  2026-10-27 (was 2026-11-02).
- `apps/web/src/config-versions/copy.ts`: the lede now states the scope;
  adds `toAudit`.
- `apps/web/src/reports/screens/Audit.tsx`: the trail rows are reversed so the
  newest line is first (the chain itself is unchanged, still checked oldest to
  newest).
- `apps/web/src/ui/Toast.tsx`: optional `link` on `show`.
- `apps/web/src/i18n/{en,ar}/swSetup.ts`: `rsToast` adds "Saved as version
  {n}."; `rsSeeChange` new.

## 3. Text changed (default pages)

- Audit trail page (#/reports/audit): order of rows reversed, newest first.
  This is deliberate (controller decision). Every audit row's position moves.
- Versions page lede (English): "Company rules and policies, as set on the Setup
  rule pages (leave, working hours, pay and holiday pay), are kept as numbered
  versions. Nothing is overwritten or deleted. Every other settings change is
  in the audit trail. This page is read only." (Arabic rewritten to match;
  NEEDS NATIVE REVIEW.)
- Versions page: new link "Open the audit trail" (en) / "افتح سجل المراجعة"
  (ar), under "How to read this".
- Version 5 date: "2 November 2026" -> "27 October 2026".
- Toast after a Save (not on the default walk): adds "Saved as version N.
  See the change" and a link. Arabic strings need native review.

Golden files: NOT edited and NOT run. Expected changes for the controller to
regenerate: hr.golden.txt and gm.golden.txt: the versions lede paragraph, the
"2 November 2026" version row, the new "Open the audit trail" link, and the
audit trail row order (every row's position).

## 4. Tests

- `apps/web/tests/unit/setup-record.test.ts` (18 tests, all pass):
  - recordSetting adds version 6, chain verifies; a secret is "changed" only;
    a no-change refused
  - one edit adds one version; an undo restores "default" and names who undid it
  - an undo restores the value before it; undoing a superseded edit adds no
    version
  - the reducer records who undid, when, and the counter place
  - "has a sample for each listed type"; one test per listed type:
    "<type> adds an audit entry" for rule-edit, rule-undo, connect-edit,
    connect-undo, signing-edit, signing-undo, access-signoff, access-unsign,
    removal. This is the test that fails if a listed Setup save loses its
    audit line.
- `apps/web/tests/unit/setup-rules.test.ts`: the rule-undo call in "records a
  choice and undoes it" now passes `who` and `on` (the action's new fields;
  the expectations are unchanged).
- No test was skipped, deleted or weakened.

## 5. Checks (real exit codes)

- `pnpm install --frozen-lockfile`: exit 0.
- `pnpm -r typecheck > /tmp/tc.log 2>&1; echo $?`: exit 0 (final run).
- `rm -rf apps/web/e2e-progress; pnpm lines`: exit 0 (final run).
- Full web unit suite (`npx vitest run tests/unit`, background): 597 files
  passed, 7216 tests passed, 1 skipped (already skipped), UNIT_EXIT=0.
- Browser check on the new build: Save shows "Saved as version 6. See the
  change"; Undo adds version 7 "Undone: Annual leave set to 31 days" by the
  same HR user; the audit trail's first row is the undo line.
- e2e (preview on 4290, shard runner), final run:

| Shard | Desktop | Phone | Failures, same on base c85585e? |
|---|---|---|---|
| setup | exit 0 (6 passed) | exit 1: setup-rules, setup-structure | yes |
| security-platform | exit 1: notify-cards chat-cards-flow (axe color-contrast) | exit 1: security-review-hr, -it | yes (contrast check is flaky across runs; notify-email failed in the first run and passed here) |
| requests | exit 1: audit-room inspection pack (axe) | exit 1: same | yes |

config-versions spec passed (security-platform desktop). Base comparison was
run in the first pass (worktree of c85585e on port 4291) with the same
failing tests.

- golden shard: NOT run (controller asked for it not to be touched).
- leak-bank-hidden: NOT run.

## 6. Not done

- Setup saves on connections, signing chain, access review sign-off and
  privacy removal write an audit line but no configuration version (controller
  scope: versions cover rules and policies only; the versions page says so).
- The intel people module flag (`intel/people/Settings.tsx:64-69`) still writes
  its audit line from the component after `i.do`, and it fires even if the flag
  is refused. Moving it into the store path is not a small change: the flag
  lives in the separate intel store (`intel/people/state.ts`) and `act` does
  not reach the demo reducer that writes audit lines. Listed here, not moved.
  Not in SETUP_SAVE_TYPES because it is not a demo-store action.
- Undoing an edit that a later edit has replaced adds no version (nothing in
  force changed); its audit line is still written.
- Golden regeneration (section 3).
- Arabic native review of the new strings.
- Money and personal-data masking: the rule-edit audit summary includes the
  amount; the Audit page masks amounts while Hide amounts is on (existing rule).
  The removal line names no personal data.
