# People extras: controller checkpoint (30 Nov 2026)

All five builds are merged on this branch (from worktree branches
claude/build-people-extras-{learning,engage,review360,schedule,assist}).

DONE (per builder reports): Learning ~87%, Engagement ~85%, 360 and
nine-box ~85%, Scheduled reports ~85%, Assistant and receipts ~75%.

REMAINING
1. `pnpm install --frozen-lockfile`, then `pnpm lines`, `pnpm -r typecheck`
   and `cd apps/web && npx vitest run tests/unit` on this merged branch
   (slices count in kernel-registry.test.ts set to 21 by hand: check it).
2. Learning: run e2e/learning.spec.ts (desktop, phone); fix selectors.
3. Assistant: run e2e/assist.spec.ts; finish verification doc.
4. Engagement, 360, schedule: write the final verification docs; run
   neighbouring e2e (home-people-d, okr, appraisals, reports shard).
5. `pnpm e2e:shard verify`; headline figures unchanged.
6. LEDGER.md 'built' note (new section 24dj), advisor critique, report.

Next step: step 1. Known failing: none known; nothing was run on the
merged tree. Per-feature checkpoint docs sit beside this file.
Resume the builders with the message 'resume'.

## Security review findings to fix on resume (review360)
1. HIGH, SubjectPage.tsx: a subject can reach the rater chooser through
   `maySuggest`/`mayChoose`. Add `v.me !== subjectId` to `mayChoose`
   (as `maySeeRaters` and `mayNineBox` already do) and pass
   `choose={!mine && mayChoose(...)}`. Add a unit test.
2. MEDIUM, view.ts `drop`: someone who chooses raters could remove a rater
   and watch the pooled aggregate change (differencing). Block removing a
   rater who has answered, hide per-rater answered status from choosers,
   and freeze rater changes once answers exist. Add a unit test.
