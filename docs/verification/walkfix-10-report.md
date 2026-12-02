STATUS: NOT DONE: undo and the other Setup save kinds write no configuration version, the audit trail is not newest first, and the golden walk was not run (see "Not done").

# walkfix-10: Setup leave change is recorded and findable

Branch: claude/walkfix-10-setup-record (from c85585e, the v2-integration head).

## 1. Facts (step 1)

Reproduced on a fresh build (port 4290), HR seat, Setup > Leave policies >
Annual leave > Edit > 31 > Save, before the change:

- The drawer closes; the inline status says "Saved"; a toast says
  "Annual leave set to 31 days. It applies from the next pay month; October
  does not change. Undo". The toast had no link.
- Save path: `setup/rules/RuleSettings.tsx` `onSave` dispatches `rule-edit`
  (`setup/rules/state.ts`, reducer `reduceRules`). Nothing else.
- Audit: `demo/audit-actions.ts` `rule-edit` writes `setup.rule-changed`,
  summary "<who> changed a rule: Annual leave set to 31 days." This line
  DID exist. Searching "leave" on `#/reports/audit` finds it. It is appended
  at the end of an oldest-first trail, so a user who looks at the top of
  the list does not see it. (The filter was not broken.)
- Versions: no action wrote a configuration version. `#/config-versions` read
  the static seed `config-versions/seed.ts` (five versions). Newest was
  version 5, dated 2 November 2026.
- The seeded 2 November date is a seed mistake: the demo day is 27 October
  2026, and the row has no scheduled-change label. Fixed to 27 October 2026.

Other Setup save kinds (traced by a read-only agent, checked against the
code):

| Kind | Page / save | Action | Audit line | Version |
|---|---|---|---|---|
| Pay setting (overtime uplift) | Working hours / Pay rules, `RuleSettings` | rule-edit | setup.rule-changed | yes (now) |
| Pay connection setting | Connect, Erp | connect-edit | setup.connection-changed | no |
| Working hours (normal day) | Working hours, `RuleSettings` | rule-edit | setup.rule-changed | yes (now) |
| Shift / schedule | none in Setup (no dispatch) | - | - | - |
| Holiday dates | Holidays, read only (no dispatch) | - | - | - |
| Holiday pay | Holidays, `RuleSettings` | rule-edit | setup.rule-changed | yes (now) |
| Feature switch (intel module) | Intel people settings, `useIntel` | flag | setup.intel-module (written by component) | no |
| Approval chain (who signs) | Signing, WhoSigns | signing-edit / signing-undo | setup.who-signs-changed / -undone | no |
| Access review sign-off | Access, Review | access-signoff | access.review-signed-off | no |
| Privacy removal | Privacy, Removal | removal | NONE found (not traced further) | no |

Undo (`rule-undo`) writes an audit line but no version.

## 2. What changed (file:line)

- `apps/web/src/setup/record/record.ts` (new): one helper, `recordSetting`,
  and the list `SETUP_SAVE_TYPES = ["rule-edit", "rule-undo"]`. Adds a
  version through `appendVersion` (packages/tenant). Secret values
  (value null) are stored as "changed" only.
- `apps/web/src/config-versions/history.ts` (new): `currentHistory(d, added)`
  = seeded history + versions made in Setup. Pure.
- `apps/web/src/setup/rules/RuleSettings.tsx:115-146`: `onSave` records the
  version through `recordSetting`, dispatches `rule-edit` and `setup-version`,
  and shows the toast with the link `#/config-versions/<n>`.
- `apps/web/src/setup/rules/state.ts`: `setupVersions` in `RulesSlice`,
  action `setup-version` (appends), `RULES_INITIAL.setupVersions = []`.
- `apps/web/src/setup/rules/module.ts:20`: `"setup-version": true`.
- `apps/web/src/setup/rules/kernel.expect.ts` (new): declares the added
  reducer and state key for `tests/unit/kernel-registry.test.ts` (no test
  expectation was edited).
- `apps/web/src/demo/audit-coverage.ts`: exemption for `setup-version`
  (its audit is the same save's `rule-edit` line).
- `apps/web/src/ui/Toast.tsx`: optional `link` on `show`, rendered after the
  message.
- `apps/web/src/config-versions/ConfigVersionsView.tsx:useHistory`: reads
  `currentHistory(data, state.setupVersions)`.
- `apps/web/src/config-versions/seed.ts:51`: "Warnings switched on" dated
  2026-10-27 (was 2026-11-02).
- `apps/web/src/config-versions/copy.ts`: lede now says which changes are
  versioned (see text changes).

## 3. Text changed (every default-page line)

English and Arabic (`apps/web/src/i18n/{en,ar}/swSetup.ts`):

- `rsToast` (shown after a Save): "... October does not change." becomes
  "... October does not change. Saved as version {n}." Arabic: appended
  "حُفظ كالإصدار رقم {n}." (NEEDS NATIVE REVIEW).
- `rsSeeChange` (new): "See the change" / "اطّلع على التغيير" (NEEDS NATIVE
  REVIEW).
- Versions lede (`config-versions/copy.ts` `lede`), English: "Each change
  made on the Setup rule pages (leave, working hours, pay and holiday pay)
  is kept as a numbered version. Nothing is overwritten or deleted. Other
  Setup changes are in the audit trail only. This page is read only."
  Arabic rewritten to match (NEEDS NATIVE REVIEW).
- Version 5 date: "2 November 2026" becomes "27 October 2026".

Golden lines that change (NOT edited; the controller must regenerate):
- hr.golden.txt:7900 "2 November 2026" -> "27 October 2026"
- hr.golden.txt:7928 the versions lede paragraph (text above)
- gm.golden.txt:7908 and :7936, the same two changes.

The toast text appears only after a Save, so it is not on the default walk.
The golden shard was NOT run (see below).

## 4. Tests

New: `apps/web/tests/unit/setup-record.test.ts` (7 tests):
- adds version 6 after the seeded five; chain verifies; value 31 stored
- records a secret as "changed" only
- refuses a save that changes nothing
- the reducer appends the version it is given
- has a sample for each listed Setup save type
- rule-edit adds an audit entry (area setup)
- rule-undo adds an audit entry (area setup)

Existing tests: no expectation was changed. `kernel-registry` needed the new
`kernel.expect.ts`, not an edited test.

## 5. Checks (real exit codes)

- `pnpm install --frozen-lockfile`: exit 0
- `pnpm -r typecheck > /tmp/tc.log 2>&1; echo $?`: exit 0 (rerun after last
  edit: exit 0)
- `rm -rf apps/web/e2e-progress` ran; `pnpm lines`: exit 0 (rerun: exit 0)
- full unit suite `npx vitest run tests/unit`: 597 files passed, 7205 tests
  passed, 1 skipped, exit 0 (the skipped test was already skipped; none added)
- targeted: audit-coverage, config-versions, setup-rules, rule-change,
  module-state, audit-actions, persist, setup-record, kernel-registry: pass
- e2e (preview on port 4290, shard runner `serve`):

| Shard | Desktop | Phone | Same failures on base c85585e? |
|---|---|---|---|
| setup | exit 0 (6 passed) | exit 1: setup-rules (No source yet), setup-structure (Pension) | yes, same two specs |
| security-platform | exit 1: notify-email (axe color-contrast) | exit 1: security-review-hr, -it (timeout) | yes, same |
| requests | exit 1: audit-room inspection pack (axe landmark-unique) | exit 1: same | yes, same |

The base comparison ran the same specs on a worktree of c85585e (build on
port 4291); the same tests fail there. These failures are not caused by this
change, but they are still failing and are not fixed here.

- golden shard: NOT run.
- `leak-bank-hidden`: NOT run.

## 6. Not done

- Undo (`rule-undo`) writes no configuration version.
- Setup changes outside the rule pages (connections, signing chain, access
  review, privacy removal, module switches) write no version; some have no
  audit line (privacy removal).
- The audit trail is still oldest first. Newest-first was requested; I did
  not reorder the chain-ordered trail because that moves every default-page
  row and the golden walk. The new line is at the end; the search finds it.
- The "Saved" inline status is unchanged; the link is on the toast only.
- Arabic strings need native review.
- Money and personal-data masking: the rule-edit summary already contains
  the amount, and the Audit page masks amounts while Hide amounts is on. No
  new masking rule was added.
- `apps/web/e2e/golden` untouched; golden to be regenerated by the controller.
