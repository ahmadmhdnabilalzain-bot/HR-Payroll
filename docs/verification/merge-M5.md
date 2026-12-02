STATUS: NOT DONE: 3 unit tests fail after merging claude/design-merge-w1 (desk-render-building money mask, and two ui-conformance ratchet tests). All four merges are in and typecheck, lines and the touched unit tests pass.

Base commit: c0a0a36f5815c2604cb120f3b6efad3d4ff0afa3 (claude/join-final, "Report: hr and gm dead-click slices green on the final build")
Branch: claude/design-joined (M5)

## Merges

Order as briefed. Every merge was clean: no conflicts, no conflict markers, no manual resolution.

| # | Branch | Merge commit | Result | Typecheck after merge |
|---|--------|--------------|--------|-----------------------|
| 1 | claude/design-merge-shell | 8df3279f | merged clean | exit 0 |
| 2 | claude/design-merge-r | d1d93869 | merged clean | exit 0 |
| 3 | claude/design-merge-w1 | ee3b91b2 | merged clean; introduces the 3 failing unit tests below | exit 0 |
| 4 | claude/design-merge-w2 | acab0605 | merged clean | exit 0 |

Partial push after merge 3 (commit ee3b91b2) to origin/claude/design-joined. Final head is acab0605 plus this report commit.

## Checks

| Check | Command | Exit code |
|-------|---------|-----------|
| 1. Typecheck | `pnpm -r typecheck` (on acab0605) | 0 |
| 2. Line length | `pnpm lines` | 0 ("line length ok (max 80)") |
| 3a. Unit tests of touched test files | `pnpm vitest run tests/unit/crm-pipeline-render.test.tsx tests/unit/crm-setup-render.test.tsx tests/unit/desk-render-midday.test.tsx tests/unit/desk-render-residence.test.tsx tests/unit/desk-render-safety.test.tsx tests/unit/gratacc-render.test.tsx tests/unit/group-tabs-fit.test.ts tests/unit/helpdesk-reports-render.test.tsx` (from apps/web) | 0 (8 files, 93 tests passed) |
| Extra: unit shard 1/3 | `pnpm vitest run tests/unit --shard=1/3` (apps/web) | 0 (255 files, 3368 passed, 1 skipped) |
| Extra: unit shard 2/3 | `pnpm vitest run tests/unit --shard=2/3` (apps/web) | 0 (255 files, 2920 passed) |
| Extra: unit shard 3/3 | `pnpm vitest run tests/unit --shard=3/3` (apps/web) | 1 (254 files: 2 failed, 252 passed; 3110 tests: 3 failed, 3107 passed) |

All three shards ran to completion inside the 9-minute limit. None was cut off.

Browser tests (apps/web/e2e/billing.spec.ts was touched) were not run, as the brief requires.

## Failing tests (shard 3/3)

Each one passes on the base commit c0a0a36f. A bisect on the merge commits shows it passes after merge 2 (d1d93869) and fails after merge 3 (ee3b91b2, claude/design-merge-w1). It is not caused by merge 4.

1. `tests/unit/desk-render-building.test.tsx` > building and energy, rendered > shows no amount, so Hide amounts has nothing to mask
   First error line: `AssertionError: expected [ [ 'bare-1000', '10188' ] ] to deeply equal []` (desk-render-building.test.tsx:88)
   Meaning: with Hide amounts on, the building page still shows a money figure (10188 in the zones table). This is a masking rule failure, not a look issue. Needs a fix in the w1 desk restyle, not a test change.

2. `tests/unit/ui-conformance.test.ts` > UI conformance ratchet > no new loading state without the Skeleton
   First error line: `AssertionError: expected [ 'setup/migration/Fields.tsx:69' ] to deeply equal []` (ui-conformance.test.ts:68)
   Cause: the w1 restyle of setup/migration (commit 3aa8fc3b) adds a loading state at Fields.tsx:69 that does not use the Skeleton.

3. `tests/unit/ui-conformance.test.ts` > UI conformance ratchet > the baseline only shrinks (drop what now passes)
   First error line: `AssertionError: UI_CONFORMANCE_WRITE=1 drops them: expected [ 'suspense' ] to deeply equal []` (ui-conformance.test.ts:92)
   Cause: the w1 batch moved baseline lines (commit 0cf486fb) and left a stale suspense entry that now passes. Not fixed here: the brief forbids editing baseline entries, and dropping one is the owner's call.

Nothing was changed to make these pass. No test, baseline, golden file or allow-list was edited.

## Notes

- Shell, r and w2 contributed no failures. The w1 batch is the only source.
- The Hide amounts leak in item 1 breaks a headline rule in the worker rules ("Hide amounts masks all money"). The controller should review it before any further merge uses claude/design-joined.
- Full logs are in the session scratchpad, not committed.
