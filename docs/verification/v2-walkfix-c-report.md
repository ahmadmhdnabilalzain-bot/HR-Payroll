STATUS: NOT DONE: group B skipped (none of walkfix-6b, walkfix-9b, walkfix-15, walkfix-16, walkfix-17 reported STATUS: DONE within 75 minutes of group A)

# v2-walkfix-c: integration report

Branch `claude/v2-walkfix-c`, built from `claude/v2-walkfix-b` (3dc4eb). Each
merge is `--no-ff`. Exit codes are real exit codes, read directly.

## Branch rows

| # | Branch (head) | Result | Merge commit | Conflicted files | Gates after the merge |
| --- | --- | --- | --- | --- | --- |
| 1 | claude/walkfix-13-documents (5fb074a) | Merged with resolution. Report says NOT DONE (golden shard not run; full unit suite not re-run; phone renewal spec fails on its starting commit); merged as instructed. | 355fbc9 | apps/web/src/home/board/tiles.ts, apps/web/src/people/expiry/Expiring.tsx, docs/design/visual-v2/text-changes.md | install 0; typecheck 0; lines 0; 3 unit files (home-board, expiry-home-agree, ui-conformance), 24 tests passed |
| 2 | claude/walkfix-14-decline-all (a059465, contains walkfix-1) | Merged with resolution. Report says NOT DONE (e2e decline specs not updated; two declines still on the files store); merged as instructed. | this commit | apps/web/src/demo/asks-state.ts, audit-actions.ts, audit-coverage.ts, papers-state.ts (2 hunks); docread/List.tsx; people/hiring/Budget.tsx (2); people/papers/kernel.expect.ts, module.ts; people/requests/Changes.tsx (2), Travel.tsx (2), kernel.expect.ts, module.ts; text-changes.md | lock unchanged; typecheck 0; lines 0; 76 unit files (every test file the branch touched that exists on this branch), 1279 tests passed |
| 3 | claude/walkfix-6-no-preset (51cf89c) | Merged clean. Report says NOT DONE (about 35 pre-chosen values left, listed in its section 4); merged as instructed. | cc1da94 | none | lock unchanged; typecheck 0; lines 0; walkfix6-defaults.test.tsx, 6 tests passed |

## Resolutions

- **walkfix-13, `home/board/tiles.ts`:** the walkfix-13 count and bands are
  kept: the figure is expired plus due in 60 days (18), the link is
  `bandHref("due-60")`, and the wording uses the base's `K` keys. New `K.dueBy60`
  (`home.boardDueBy60`) in `i18n/en/home.ts` and `i18n/ar/home.ts`.
  `boardBuckets` takes the walkfix-13 text (en and ar). The Arabic for
  `boardDueBy60` and `boardBuckets` is new and NEEDS NATIVE REVIEW.
- **walkfix-13, `people/expiry/Expiring.tsx`:** the base `Card pad="sm"`
  wrapper is kept; the body is walkfix-13's (`lede`, `actsWidth={400}`).
- **walkfix-14, decline rule:** `demo/asks-state.ts` keeps the base's
  issue-once guard and adds the decline rule (a decline with no valid reason
  is ignored). `demo/audit-actions.ts` keeps the base verb map and adds
  "A reason was given" (text never copied). `demo/papers-state.ts`: both
  the base `paper-remind` and the walkfix-14 `paper-decline` reducer kept.
- **walkfix-14, screens:** the base visual-v2 markup (`Card`, `SectionHeader`,
  `StatusChip`, `KeyValues`) is kept on every screen; walkfix-14's
  `DeclineControl` and `DeclineReason` replace the one-click buttons and the
  reason lines. `docread/List.tsx` shows the reason on a declined row only
  once (no duplicate with the base's line). `people/hiring/Budget.tsx`,
  `people/requests/Changes.tsx` and `Travel.tsx`: the reason line sits inside
  the base card, before its close.
- **Kernel and audit lists:** unions (`people/papers/kernel.expect.ts`,
  `people/papers/module.ts`, `people/requests/kernel.expect.ts`,
  `people/requests/module.ts`, `demo/audit-coverage.ts`), so every key from
  both sides stays.
- **text-changes.md:** union.

## Decline check (brief: tests that decline in one click)

- Every e2e spec that clicks a decline was read (11 specs, plus unit tests
  for each module): tax-returns, esign-d5, contracts, learning, shift-rotation
  and compoff-bradford give a reason before they decline. meetings.spec.ts
  clicks "Decline" on a meeting invite (an attendee reply, not a decision), so
  it is not a decline the rule covers. No expectation was changed.

## Group B (skipped, all five)

| Branch | Head checked | Report at deadline | Result |
| --- | --- | --- | --- |
| claude/walkfix-6b-no-preset | 45b0862 | none on the branch | skipped |
| claude/walkfix-9b-arabic | a446392 | none on the branch | skipped |
| claude/walkfix-15-nav | d3f01b5 | none on the branch | skipped |
| claude/walkfix-16-manager-rest | 8b51b99 | none on the branch | skipped |
| claude/walkfix-17-demo-letters | c04bd1f | none on the branch | skipped |

Each was polled every 5 minutes for 75 minutes after group A; their heads
moved during the wait, but no report reached STATUS: DONE. Their work is not
in this branch. A dry run (git merge-tree) on the earlier heads showed
conflicts in home/board/words.ts, HomeBoard.tsx, team-today.ts, ApprovalForm.tsx,
LeaveFor.tsx, text-changes.md and audit-coverage.test.ts.

## Browser checks (after the last merge, walkfix-6, on cc1da94)

Preview server on port 4411 (`node scripts/e2e-shard.mjs serve`, `--trace off`, `--workers=1`).

| Check | Result |
| --- | --- |
| e2e/phone-no-sideways.spec.ts (phone) | 24 passed, exit 0 |
| e2e/arabic-rtl.spec.ts (desktop and phone) | 34 passed, exit 0 |
| e2e/no-dead-clicks.spec.ts (desktop) | NOT COMPLETE: the run hit the 30-minute background limit after about 630 of 1464 tests. 29 distinct groups failed in what ran (intel, people, doc, mailmerge, payelements and others, for several seats). |

The dead-click failures are PRE-EXISTING. Two groups were re-run on the base
commit 3dc4eb in a separate worktree (same port scheme, own install and build):
- `gm: ... [intel]`: base fails with 5 dead, the same tiles as this branch.
- `hr: ... [people 1/2]`: base fails with 2 dead and 34 dead, the same
  elements as this branch (appraisal overview cards, skills tiles, safety list rows).
The other failing groups were not re-run on the base, so their origin is not
proven here. Fixing these is outside this integration (they are the
visual-v2 cards without a link or `data-static` marker), and no test was
changed to make them pass.

## Test expectations changed

None so far.

## Suite and shard numbers

- After group A (on cc1da94 plus the report commit): full web unit suite
  (`apps/web`, `pnpm vitest run tests/unit`, exit 0): 633 files passed, 7610
  tests passed, 1 skipped, 0 failed. `node scripts/e2e-shard.mjs verify`: exit 0
  (the script's notes about specs that run in more than one shard are not
  failures). `pnpm -r typecheck`: exit 0. `pnpm lines`: exit 0.
