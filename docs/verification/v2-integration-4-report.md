STATUS: DONE

# v2-integration-4 report

Branch: claude/v2-integration. Start: c85585e (v2-integration-3 report).
All seven merges were made with `git merge --no-ff`, each pinned to the
commit in the brief. No head had moved. No merge was aborted.
No pull request, no deploy, nothing pushed to any other branch.

## Merges

| # | Branch | Commit | Merge commit | Conflicted files | Exit codes (typecheck / lines / unit) | Fixes and notes |
|---|---|---|---|---|---|---|
| 1 | claude/v2-people | d85ba93 | 1e53b0f | apps/web/src/postings/PoolMatch.tsx, postings/Postings.tsx, recruiting/Board.tsx, recruiting/Hub.tsx, recruiting/Reports.tsx, reports/planning/Compensation.tsx, tests/unit/ui-conformance.baseline.json | 0 / 0 / 0 (89 files, 1204 tests); conformance 0 (6 tests) after fixes | Six source files resolved to the incoming layout with HEAD behaviour kept (sub-agents, one file each; verified by typecheck, the unit suite and the e2e runs, not by a line-by-line read of every hunk). Compensation.tsx had a duplicate `ui/kit` import: merged into one. Baseline: referrals locator 12 to 13 (incoming); reports/Reports.tsx suspense locators set to the merged file's lines 69 and 78 (the incoming side had 70 and 79, which were wrong; the test failed until fixed). Reports.tsx dropped the `reports-pool.module.css` import, so that stylesheet may now be unused (not removed here). |
| 2 | claude/walkfix-2-hire-form | 1cd25fd | 75a5a8f | none | 0 / 0 / 0 (29 files, 477 tests); hire-form-start and requestGaps rerun later, 0 | Clean. |
| 3 | claude/walkfix-3-attendance | d09f8e0 | 7cbd494 | none | 0 / 0 / 0 (5 files, 66 tests) | Clean. Branch report is NOT DONE: its time e2e shard did not pass in its container (devices.spec WebKit missing, planning-wp25 and wfh-agent). Not re-run in this job's e2e. |
| 4 | claude/walkfix-4-manager-home | 908f694 | f0fba31 | none | 0 / 0 / 0 (11 files, 109 tests); overlap with walkfix-3: team-agree, team-status, manager-home-decisions, home-board, tenants-three, ops-bb4, reflect-where: 0 (7 files, 101 tests) | Clean textually, and checked by the overlap tests. Walkfix-3's "My team today" card (myTeamTile) and walkfix-4's decision cards (my-overtime, my-purchase, my-checkins) are both on the manager board. Branch report is NOT DONE: core shard phone e2e privacy-removal "removal-on-chain-anonymises" fails; not built on base to prove pre-existing. |
| 5 | claude/walkfix-5-phone-bar | 0415f74 | 843d80d | docs/design/visual-v2/text-changes.md | 0 / 0 / 0 (4 files, 44 tests); phone-clock-bar.test.ts 0 | Conflict was rows only: union, every row kept, markers removed. Branch report is NOT DONE: text still scrolls under the phone bar (fixed overlay). |
| 6 | claude/walkfix-7-consent | a28b75c | 6fa70c6 | docs/design/visual-v2/text-changes.md | 0 / 0 / 0 (3 files, 23 tests) | Conflict was rows only: union, every row kept. Clock bar (walkfix-5) and consent sheet (walkfix-7) both kept. |
| 7 | claude/walkfix-11-letters | ad6759c | a52051b | none | 0 / 0 / 0 (8 files, 75 tests); kernel-registry and module-state 0 | Clean. Branch report is NOT DONE: golden walk fails on the changed default-page text (goldens not edited, per the brief). |

Not merged (as instructed): walkfix-1, 6, 8, 9, 10, 12, 13, 14.

## Gates (after the last merge)

- `pnpm install --frozen-lockfile` (once, during merge 1 checks): exit 0. Lockfile not changed by any merge.
- `pnpm -r typecheck`: exit 0 (after the duplicate import fix in Compensation.tsx).
- `rm -rf apps/web/e2e-progress; pnpm lines`: exit 0.
- Full web unit suite, `pnpm vitest run tests/unit` in apps/web: exit 0. Test Files 605 passed (605); Tests 7291 passed, 1 skipped (7292).
- `node scripts/e2e-shard.mjs verify`: exit 0. It printed warnings that some specs (waiting-count, devices, and others) appear in more than one shard; the verify step itself passed.
- E2E on a preview server built from this checkout (`E2E_PORT=4310 node scripts/e2e-shard.mjs serve --rebuild`; port 4173 not used; stopped after):
  - e2e/phone-no-sideways.spec.ts, phone: exit 0, 24 passed.
  - e2e/no-dead-clicks.spec.ts, desktop, `-g "self-test"`: exit 0, 3 passed.
  - hiring-req, hiring, phone-clock-bar, papers, asks-bb1, desktop: exit 0, 23 passed, 1 skipped.
  - the same five, phone: exit 0, 16 passed, 8 skipped.
  - No red test in these runs, so no red-on-base check was needed.

## Expectations changed

By this job: none, except one ratchet locator (not an expectation):
- apps/web/tests/unit/ui-conformance.baseline.json: "people/referrals/index.tsx" 12 to 13 (the site is at line 13 in the merged file); "reports/Reports.tsx" suspense entries kept at 69 and 78 (base values, which match the merged file). No entry added.

Carried from the branch reports (made on those branches, not changed here):
- walkfix-3: ops-bb4.test.ts counts `[27,2,1,0,0]` to `[27,2,0,0,0,1]`; absent exception for emp-020 removed; manager team `[016..020]` to `[017..020]`; reflect-where.test.ts Home vs Attendance now both "In" at 08:03.
- walkfix-4: home-board.test.ts card ids gained my-checkins, my-overtime, my-purchase; tenants-three.test.tsx inbox list is four ids, count six; e2e/appraisals.spec.ts "Reviews to do: 2" to "2 to rate now".
- walkfix-11: asks.test.ts ("pending" to "for-signature"; finished chain reads "Signed" until HR issues); e2e/papers.spec.ts and e2e/asks-bb1.spec.ts updated for the sign-off and issue flow.

## Figures

No money figure was changed by this job, and no test was weakened, skipped or deleted. The unit suite includes the headline figure tests and passed. The golden shard was not run (not in the brief's list); see below.

## Golden and red items carried forward

- apps/web/e2e/golden was not touched (diff against c85585e is empty). The merged branches changed default-page text that the golden walks read: walkfix-3 (Attendance and team lines), walkfix-4 (HR 7 to 6 and GM 14 to 4 on the Operations badge), walkfix-11 ("Sign and issue", "Ready: download"). Golden files need regenerating with figure proof by the controller.
- Branch-reported failures not reproduced in this job: walkfix-3 time shard (WebKit missing in container; planning-wp25; wfh-agent ordering); walkfix-4 core shard phone privacy-removal; walkfix-11 esign-d5 phone (pre-existing on base per its report).

## Items for review

- recruiting/Board.tsx: column Card variant is "flat" (incoming) instead of HEAD's "tinted".
- recruiting/Hub.tsx: HEAD's wide/narrow card classes dropped; icons CalendarDays and Signature used (HEAD: CalendarCheck, FileCheck2).
- planning/Compensation.tsx: `.wrap` replaces `.block` on the pools card; width not visually checked.
- postings/Postings.tsx: PostingRows lost HEAD's Card pad="md" wrapper (layout only).
- Walkfix-5 phone bar: text still scrolls under the fixed bar (branch NOT DONE).
- Walkfix-3 clock alerts still use the clock-only rule (owner decision, per its report).
