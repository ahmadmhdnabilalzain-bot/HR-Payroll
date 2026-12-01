# Final Q2 gate run

Commit under test: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate).
Gate runner only: no product code, tests or scanners were changed.
Each shard: `pnpm e2e:shard <name> -- --workers=4 --trace off`, one after the other, `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`.

**Verdict: 4 of 5 shards fail. Only `setup` passes.**

| Shard | Listed | Passed | Failed | Skipped | Minutes | Rerun (passed/failed/skipped, min) |
|---|---|---|---|---|---|---|
| time | 148 | 107 | 17 | 24 | 2.9 | 106 / 18 / 24, 2.7 |
| intel | 206 | 161 | 5 | 40 | 3.0 | 161 / 5 / 40, 3.0 |
| reports | 88 | 82 | 3 | 3 | 2.5 | 82 / 3 / 3, 2.5 |
| ui-conformance | 12 | 4 | 2 | 6 | 15.1 | 4 / 2 / 6, 15.1 |
| setup | 12 | 12 | 0 | 0 | 0.5 | not needed |

## How the reruns were done
The shard script reran the whole shard, not just the failing files: I passed file filters after `--`, but the script ignored them and ran the full shard (148 tests again). Every rerun is therefore a full shard rerun, with the same code and build. Nothing was edited between runs.

## time (17 failed, rerun 18 failed)
Failing in both runs (desktop and phone unless noted):
- `attendance-pay.spec.ts:42` back from long leave: record a return. First error: `getByText('No one is on long leave or back from it.')` not found.
- `devices.spec.ts:79, 104, 109, 115` (desktop only). First error: `browserType.launch: Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh`. The WebKit browser is not installed in this environment, so this is an environment gap, not a product failure.
- `shift-rotation.spec.ts:86` an employee asks for a shift change and the manager declines it. First error: `getByRole('button', {name:'Decline'}).last()` not found (expected disabled).
- `shift-rotation.spec.ts:118` a signed off change shows on the roster after publishing (phone). Run 1: `getByText('Your shift change is signed off')` not found. Rerun: 30 s timeout clicking a button.
- `staffing.spec.ts:18` (desktop). First error: `getByText(/Staffing is for HR/)` not found.
- `time-finish.spec.ts:13` leave days skip the sample public holidays. First error: strict-mode violation, `getByLabel('First day')` matches 2 elements (the date input and a calendar day button).
- `time-finish.spec.ts:70` help cards open a walkthrough. First error: strict-mode violation, `getByRole('button',{name:'Next'})` matches the "Suggested next steps" button and the walkthrough Next button.
- `time.spec.ts:38` time pages open and employee is turned away. First error: strict-mode violation, `getByText(/^This page is (for |outside)/)` matches the breadcrumb span and the h1.

Changed between runs (possible flakes):
- `punch-devices.spec.ts:37` failed on desktop in run 1 (`dev-check` showed "Already kept: 0", expected "Already kept: 13") and on phone in the rerun.
- `shift-rotation.spec.ts:144` desktop failed in run 1 only (timeout clicking "Sign off").
- `shift-rotation.spec.ts:20` phone failed in the rerun only (`heading 'Changes this week'` not found).
- `shift-rotation.spec.ts:86` phone failed in the rerun only.

## intel (5 failed, identical in both runs)
- `insights.spec.ts:30` desktop and phone. First error: `locator('main')` expected to match `/\d,\d{3}/`, not found.
- `intel-governance.spec.ts:82` desktop. First error: `getByText('Request raised. The other approver is next.')` not found.
- `intel-governance.spec.ts:198` desktop and phone. First error: 30 s timeout waiting for `getByRole('button', {name:'By approver role'})`.

## reports (3 failed, identical in both runs)
- `scheduled-reports.spec.ts:126` desktop. First error: `getByText('No scheduled reports yet.')` not found.
- `sweep-wp19-reports.spec.ts:30` desktop and phone. First error: strict-mode violation, `getByRole('cell',{name:'Repaid'})` matches 3 elements.

## ui-conformance (2 failed, identical in both runs)
- `ui-conformance.spec.ts:46` "D template: sales_manager screens keep the checklist" and "D template: service_manager screens keep the checklist", both desktop. First error: test timeout of 900000 ms, waiting for `getByRole('menuitemradio', {name: /x/}).first()`. Each run took about 15 minutes because of this timeout. 6 phone tests skipped.

## setup
12 of 12 passed in 27 s.

## Reading
- Most `time` and `reports` failures are strict-mode locator violations (a selector matching two elements), which look like test selectors out of date with the UI, not behaviour bugs. This is an assessment from the error text; I did not check the code.
- The 4 `devices.spec` failures need the WebKit browser installed; they say nothing about the product.
- Raw logs: `apps/web/e2e-progress/*.log` (git-ignored, not committed).
