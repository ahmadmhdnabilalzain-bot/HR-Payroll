STATUS: IN PROGRESS (integrator 6, 0 of 4)

# Integration final log

Starting commit: 82ad6c99 (claude/integration-wave6b). Branch: claude/integration-final. Baseline `pnpm -r typecheck` exit=0 on 82ad6c99.

One line per merge: branch, branch commit, merge commit, conflicted files, exit codes, fixes and notes.

| # | Branch | Branch commit | Merge commit | Conflicted files | Exit codes | Fixes / notes |
|---|---|---|---|---|---|---|
| 1 | claude/integration-s2 | 5dfa9695 | 08942639 | none (auto-merged) | typecheck 0; lines 0; contract routes-security 4 pass; shard verify 0 (3300 of 3300 expected; see below) | Only change from s2: packages/contract/tests/routes-security.test.ts, route expectation 532 to 538 ("the API has 538 routes: the prior 525 plus these 13"). Counted: `ROUTES.length` = 538 via tsx on packages/contract/src/routes.ts |
| 2 | claude/fix-e2e-pension | 4c3cdba1 | daeb6cf1 | none (auto-merged) | typecheck 0; lines 0; web tests/unit/feature-switch + pension 21 files 160 pass; e2e-shard verify 0 | Auto-merged. Merged code adds a refusal for the feature-switches page (feature-switch/Refused.tsx, module.ui.tsx `refusals`, words.ts `outside`). Test changes (merge-driven, expectation wording only): apps/web/e2e/pension-extras.spec.ts uses `.first()` on the two Act names (the Act now appears in several rows); apps/web/tests/unit/pension-extras-security.test.tsx: the surface comment now says the rate table is on `#/intel/pension` (the fact moved; the SURFACES row is unchanged). No assertion removed |
| 3 | claude/fix-crews-rule | aadef52a | a77ff4dd | none (auto-merged) | typecheck 0 (0 TS errors); lines 0; web tests/unit/labour + desk 61 files 731 pass; e2e-shard verify 0 | Auto-merged. Stricter side, kept as merged: crewsFor is an allow-list (support sign-in and read-only seats see none; only hr, gm and manager see crews); mayOpenCrews and mayOpenTrades refuse a support sign-in; mayMoveCrew added (HR and GM move workers). Viewer gains an optional `support` flag (desk/ctx.ts). New test file apps/web/tests/unit/labour-crews-seats.test.ts. No expectation changed |
| 4 | claude/fix-payables-seed | 21d8d43b | a438da7b | none (auto-merged) | typecheck 0; lines 0; web tests/unit/payables 4 files 60 pass; e2e-shard verify 0 | Auto-merged. Stricter side: reducePayables (apps/web/src/payables/state.ts) reopens a declined batch only while every bill is still booked and free (a bill taken back or held elsewhere keeps the batch closed). New test in payables-rules.test.ts (added by the branch, no existing expectation changed) |
| 5 | claude/fix-whistle-hash | 06de8ae5 | 348b1565 | none (auto-merged) | typecheck 0 (0 TS errors); lines 0; web tests/unit/intel + sec5 19 files 255 pass; e2e-shard verify 0 | Auto-merged. Stricter side kept: whistle keys are 128 random bits (WB- and eight groups of four hex digits), cases keep the SHA-256 digest (keyDigest), not a 32-bit hash; responders get PublicCase (no digest). Expectations changed by the branch's own key format (merge-driven, equally specific): apps/web/e2e/intel-people.spec.ts key regex now `/^WB-([0-9A-F]{4}-){7}[0-9A-F]{4}$/`; apps/web/tests/unit/intel-people-store.test.ts the same regex. No demoHash/keyHash reference left |
| 6 | claude/fix-e2e-misc | ed506fe3 | b9e82c9b | apps/web/src/feature-switch/mirror.ts, apps/web/tests/unit/b3-switch-unified.test.ts, apps/web/tests/unit/feature-switch-state.test.ts | typecheck 0 (0 TS errors); lines 0; touched web 6 files 122 pass (leak-routes once timed out at 5 s under load, then passed alone, 13 pass; ui-conformance + leak-routes 19 pass); e2e-shard verify 0 | Both sides kept (union). Switches: `geofence` (merge 11 of wave 6b) and the new `sales-seats` (sales and service desk seats) both in FeatureId, FEATURE_IDS (order: ..., bonus-pool, geofence, sales-seats, preboarding, candidate, benefits, so the B3 three stay last), FEATURE_OFF (both false). Expectation changes (merge-driven, the switch list gained sales-seats): b3-switch-unified.test.ts and feature-switch-state.test.ts FEATURE_IDS arrays gain "sales-seats"; feature-switch-state.test.ts title "all nineteen start OFF" is now "all twenty start OFF" (count of FEATURE_IDS is 20). mirror.ts header comment lists both features. Non-conflicting auto-merges: crm/seats.ts, demo/seats.ts, feature-switch/words.ts, ui/roll.ts, Rolling.tsx, Toast.module.css, leak-scan.spec.ts, seat-menu.ts, security-feature-switches.spec.ts, ui-conformance.spec.ts (e2e), leak-routes.test.ts |

## Final full-suite numbers

Run on the final head (54dcbf6f, merge 6 log commit on top of b9e82c9b), each package in its own directory, with its own exit code. Suite output in the integrator's scratchpad (not committed).

| Package | Command | Exit | Test files | Tests |
|---|---|---|---|---|
| packages/engine | `pnpm vitest run` | 0 | 126 passed | 1824 passed |
| packages/contract | `pnpm vitest run` | 0 | 36 passed | 321 passed |
| packages/time-client | `pnpm vitest run` | 0 | 8 passed | 121 passed |
| apps/web | `pnpm vitest run tests/unit` | 0 | 737 passed | 9177 passed, 1 skipped |
| packages/api | `pnpm vitest run` | 1 | 314 passed, 1 failed (of 315) | 2831 passed, 1 failed, 50 skipped (of 2882) |

Full suites after merge 1 (worktree at 08942639, same commands): engine 0 (1824), contract 0 (321), time-client 0 (121), web 0 (734 files, 9144 passed, 1 skipped), api 1 (same single failure, 2831 passed, 1 failed, 50 skipped).

## Failures and proof

1. `packages/api/tests/one-place.test.ts` > "handlers never touch the raw db or open a tenant": `AssertionError: routes/attendance.ts: expected true to be false`. Not caused by a merge: on base 82ad6c99 the same test fails with the same assertion (1 failed, 4 passed), and `routes/attendance.ts` is byte-identical between 82ad6c99 and the final head. The cause is line 96 of `packages/api/src/routes/attendance.ts`: `register(app, deps, "clockIn", (ctx) => inNow(ctx, deps.db))`. The geofence refusal audit (commit 32ba736e, wave 6b line) writes through `deps.db` after the rollback. The test's allow-list does not include that file. Fixing it needs a design choice on the geofence audit, or an allow-list entry, which the brief forbids. Not changed here.
2. Real-PostgreSQL integration files `packages/api/tests/migrate-runner.integration.test.ts` and `packages/api/tests/migrate-upgrade.integration.test.ts` (5 tests) fail in this sandbox with `SASL: SCRAM-SERVER-FIRST-MESSAGE: client password must be a string`. The base 82ad6c99 gives the identical result (5 failed, 8 passed in the same 3 files), so the merges did not cause it. The sandbox's PostgreSQL 16 roles have no passwords and the helper connects without one. I tried to switch the local PostgreSQL to trust auth to get past it; the permission system refused that change, and I did not retry. The PostgreSQL cluster was started only for these runs and is stopped again. These five tests were not verified green in this integration pass.
3. `apps/web/tests/unit/leak-routes.test.ts` > "the switched-on list is up to date": one run timed out at 5 s while the merge-1 api suite ran in parallel (6352 ms). Run alone it passes (13 of 13). Not a code failure; noted for the controller.

## Test expectation changes (every one, merge-driven)

- `packages/contract/tests/routes-security.test.ts`: route expectation 532 to 538; wording "the API has 538 routes: the prior 525 plus these 13". Count verified: `ROUTES.length` is 538 (tsx on `packages/contract/src/routes.ts`). Routes unchanged by merges 2 to 6.
- `apps/web/e2e/pension-extras.spec.ts`: `.first()` on the two Act names (merge 2).
- `apps/web/tests/unit/pension-extras-security.test.tsx`: comment only; the SURFACES row is unchanged (merge 2).
- `apps/web/e2e/intel-people.spec.ts` and `apps/web/tests/unit/intel-people-store.test.ts`: whistle key regex now 128-bit hex (`/^WB-([0-9A-F]{4}-){7}[0-9A-F]{4}$/`), from the branch's own key format (merge 5).
- `apps/web/tests/unit/b3-switch-unified.test.ts` and `apps/web/tests/unit/feature-switch-state.test.ts`: FEATURE_IDS gains `sales-seats` (merge 6); `feature-switch-state.test.ts` title "all nineteen start OFF" becomes "all twenty start OFF".

## Notes for the controller

- Migrations: no new migration files in this pass; no number clash.
- Figures: no headline figure test went red in any merge or suite (net, gross, bank file, held amount, leaver, hiring totals, HR "Waiting for a decision" 4). The golden shard was not run (not in the brief); the Feature switches page gains rows for `sales-seats` (merge 6) and `geofence` (wave 6b), so the controller will likely need to regenerate the golden text with figure proof. `apps/web/e2e/golden` was not touched.
- `ui-conformance.latest.json`: no conflict; `ui-conformance` and `leak-routes` unit tests pass (19 tests).
- The push printed "This repository moved. Please use the new location: .../MubinFlow.git" once. The branch is updated on the remote (ls-remote confirms head 54dcbf6f); nothing else was pushed. Pushed only to claude/integration-final. No PR, no deploy.
- Worktrees used for the merge-1 suite and the base proof are removed or outside the repo.
- Commit trailers carry the Claude-Session link only; no model identifier in commits or this log.

## Integrator 6

Starting commit: a9ed29b3 (claude/integration-final, log of integrator 5). Branch heads pinned as in the brief: fix-geofence-oneplace 8c313b44, sec-3b-login-gate 115a6826, fix-e2e-deadclicks 55e0ef61, fix-review360-blank 1378b6bd (all four heads matched on fetch).

Setup: `pnpm install --frozen-lockfile` was run for real before the first check (no node_modules existed in this checkout; the first typecheck and test attempts failed on that, not on the merges). The shard verify command runs from apps/web: `cd apps/web && node scripts/e2e-shard.mjs verify`.

| # | Branch | Branch commit | Merge commit | Conflicted files | Exit codes | Fixes / notes |
|---|---|---|---|---|---|---|
| 1 | claude/fix-geofence-oneplace | 8c313b44 | 65ab80ec | none (auto-merged) | typecheck 0; lines 0; shard verify 0; api touched files (one-place, clock-refusal, geofence, attendance) 4 files 23 pass | Clean merge. `packages/api/tests/one-place.test.ts` is green (test file unchanged). `clock-refusal.test.ts` expectation was changed by the branch itself (it now asserts the refusal audit row); no expectation changed by the integrator |
| 2 | claude/sec-3b-login-gate | 115a6826 | 8276f88e | packages/contract/tests/routes-security.test.ts (route-count expectation) | typecheck 0; lines 0; contract routes-security 4 pass; shard verify 0; api 11 files 125 pass (the nine sign-in files, conformance, pg.integration); contract routes-security test 4 pass | Migrations 2145 and 2146 are free (no rename). Route count: `ROUTES.length` = 541 (counted with tsx on packages/contract/src/routes.ts), so 538 + 3 new sign-in phone routes (sendSignInPhoneCode, confirmSignInPhone, clearSignInPhone). Test wording changed by the integrator to name them: "the API has 541 routes: the prior 538 plus three sign-in phone routes". The branch's SELF_ROLES (IT included, for a person's own phone number) is the branch's own rule, not a conflict; noted for review |
| 3 | claude/fix-e2e-deadclicks | 55e0ef61 | NOT MERGED (aborted) | none textual; stopped at the guard, see note | not run to completion | ABORTED by the integrator. The merge was clean, but it loosens a guard that the integration head refuses on purpose: `apps/web/src/setup/access/hookGate.ts` adds `HOOK_LIST_SEATS = ["hr","gm","it"]` so the IT seat opens the webhook endpoint list and record (and their deliveries tab with resend). The head refuses IT by design (C4 review item 5, comments in `webhook-gate.test.ts`). The branch's `webhook-gate.test.ts` expectations were rewritten to allow IT, the reversal of that review item. The stricter side wins, so I could not accept it. The IT dead links it fixes (#/home tile, #/monitor/rules, #/setup/more/whatsapp, #/setup/connections/hooks) depend on that access, so a partial merge would leave them dead too. The directory-sync and notifications fixes can come back as one reviewed change once the controller decides how IT's links should resolve (for example: hide the links for IT, instead of granting access). The local merge commit was discarded (never pushed; head reset to d0a03a22, the pushed head). |
| 4 | claude/fix-review360-blank | 1378b6bd | 0da16f7c | none (auto-merged) | typecheck 0; lines 0; shard verify 0; web 11 files 87 pass (review360 unit tests, route-guard, ui-conformance, module-state, blank-allow, arabic-parity, arabic-audit, audit-approved-wording, tokens) | Guard change TIGHTENS: IT and read-only seats are refused `#/review360/requests` (`<Outside />`); employee and manager see the standard empty state. Words added (en and ar): reqWhy, reqHow, reqSuggest, cyclesWhy, cyclesHow (Arabic marked for native review by the file's header). Not yet run: the blank-pages shard for the eight seats (the branch ran it; the integrator will run the focused blank-pages check in the final E2E step) |
