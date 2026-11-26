# Plan 10 build report (performance, learning, talent)

Branch `api-plan-10`, worktree
`/home/user/HR-Payroll/.claude/worktrees/agent-a414da0c095a51d35`, built
on `claude/quirky-wozniak-b7xkvr` at `70c763f`, then merged with its
tip `338ce48` (Plan 13 and review fixes). Not pushed.

## Commits

| Task | Commit | Message |
|---|---|---|
| 1 | `3c658da` | feat(api): talent registry, settings, scales |
| 2 | `6a9787c` | feat(api): org chart, skills, succession |
| 3 | `c955f38` | feat(api): KPI and OKR tracking |
| 4 | `ba5b692` | feat(api): appraisal cycles and 360 reviews |
| 5 | `134e2fb` | feat(api): calibration view and cycle close |
| 6 | `24097d1` | feat(api): bonus proposals into pay inputs |
| 7 | `8c60624` | feat(api): training, certifications, compliance |
| 8 | `71a3760` | feat(api): policy acknowledgement tracking, kudos |
| 9 | `0bb0f58` | feat(api): pulse surveys and eNPS, handover |
| merge | `a741cce` | Merge claude/quirky-wozniak-b7xkvr into api-plan-10 |

## Status

All nine tasks are built: 75 routes in `TALENT_ROUTES` (5 + 10 + 9 +
10 + 4 + 9 + 14 + 6 + 8), migrations 1001 to 1009, 14 features. The
plan's fresh per-task reviews (Task 6, money; Task 9, privacy) and the
whole-branch review were not run: the launching instruction forbade
subagents, so they are for the coordinator to dispatch.

## Tests

Final run after the merge (see "Final test counts" at the end).
Every Review Focus test name is present: `survey_results_closed_only`,
`suppression_blocks_subtraction`, `appraisal_peer_authors_hidden`,
`bonus_hidden_from_manager_and_employee`, `bonus_never_auto_pays`,
`org_chart_cycle_breaks_once`, `org_chart_manager_left_is_root`,
`manager_cycle_refused`, `cert_expiry_clamps_month_end`,
`compliance_excludes_leavers`, `cert_alert_uses_dubai_date`.
Real PostgreSQL 16 (non-superuser runtime role): the whole-API flow
includes every talent route, plus two Plan 10 races in
`tests/helpers/pg-concurrency-talent.ts` (two bonus generations at once
leave one proposal per appraisal; one survey answered twice at once
leaves one response).

## Adaptations to the plan (the codebase differs)

1. List responses use Plan 3's `{ items }` envelope, not bare arrays
   (`RatingScaleList`, `SkillList`, `KpiList`, ...).
2. Contract files are split per task to stay under 300 lines:
   `routes-talent-*.ts`, `examples-talent*.ts`, `registry-talent.ts`,
   `errors-talent.ts`, plus `certifications.ts` beside `training.ts`.
3. `ROUTE_GROUPS` order is `[CORE, HR, DOCUMENT, TIME, CHANNEL,
   TALENT]` (the order `ROUTES` already had, Plan 13's group, then
   ours). The Plan 8 and Plan 13 route tests check membership, not
   position or totals.
4. The migration runner takes Plan 12's shape (`byNumber` exported)
   with the plan's one-file-per-number check; Plan 13's 13xx files fit.
5. `MANAGER_CYCLE` and the recursive check already existed in Plan 3
   (`employee-writes.ts`); it is extracted to
   `talent/manager-cycle.ts` (`assertNoManagerCycle`) and called from
   there.
6. Plan 8's `addCheckIn` and `getGoal` are request handlers; thin
   wrappers `addGoalCheckIn(ctx, goalId, body)` and `loadGoal(ctx,
   goalId)` live in `talent/kpis.ts`. Likewise `loadPayRun` and
   `loadRunPayslip` (in `talent/bonus-pay.ts`, over Plan 3's `loadRun`
   and `payslipsOfRun`) and `listLibraryDocuments` /
   `visibleLibraryDocument` (in `talent/policy-ack.ts`, over Plan 7's
   `listLibrary` and `visibleLib`), so no earlier plan's file changes.
7. Audit is an allowlist: `allowlist-talent.ts` adds only ids, counts,
   dates and flags (`skillId`, `fields`, `asOf`, `goalCheckIn`,
   `participantCount`, `copied`, `created`, `existing`, `skipped`,
   `courseId`, `recipientCount`, `withValue`, `invitedCount`,
   `responseCount`); `changed`, `count`, `status`, `kind` and Plan 6's
   `payRunId` are reused. The collision test covers the expense, HR,
   time, document and channel lists.
8. `ErrorDetail` accepts strings only, so `BONUS_PLAN_INVALID` sends
   `missing: ["2"]`.
9. `SETTINGS_VERSION_CONFLICT` already exists in Plan 13 (409, same
   meaning); Plan 10 shares it and adds no web text for it.
10. The WFH capture-column guard learns Plan 10's title columns
    (`succession_plans`, `objectives`, `kpis`, `courses`, `surveys`).
11. Self routes: `/v1/me/peer-reviews` and
    `/v1/me/acknowledgements-due` answer 200 (an empty list, or every
    document the caller sees) for owner and hr without an employee
    link; only `respondSurvey` needs a link (422 `NO_EMPLOYEE_LINK`).

## Decisions (builder's calls)

1. Commit trailer: the harness reminder names Claude Opus 5.5; the
   launching message asked for "Claude Sonnet 5.5". As the Plan 9
   builder did, the harness line is kept (only the user's own
   instruction outranks it); the session line is the same in both.
2. Stricter than the plan (privacy): the manager sees the peer (360)
   summary only once the cycle has left `open`. Under the plan's
   rule a manager could read the summary at three submissions and
   again at four and isolate the fourth peer's answers.
3. Survey response ids come from `randomBytes` (a v4 uuid), never the
   app's id source, which is sequential in tests and could be
   time-ordered elsewhere.
4. Non-payroll members list and open only surveys they were invited
   to (others 404); drafts are owner and hr only.
5. The kudos audit records `recipientCount` and a `withValue` flag,
   not the company value text (the allowlist holds no free text).
6. The skill audit's `fields` are the words `self`, `confirmed`,
   `note`, so no level field name reaches the log.
7. Mark-included order: proposal approved, run found, same period
   (422), the payslip line present (409 `BONUS_NOT_IN_RUN`), then the
   run approved (409 `RUN_NOT_APPROVED`). This is the order the plan's
   `bonus_never_auto_pays` sequence needs.
8. `OWNER_REQUIRED` applies to KPIs only; an objective's owner is
   optional (defaults to the subject, else the caller's employee).
9. A cycle's participants are employees active on the Dubai date who
   joined by the period end; the manager is snapshotted even if they
   have left (then owner or hr write the manager review only when the
   snapshot is null).
10. `getCalibration` on a draft cycle answers 409 `CYCLE_NOT_OPEN`.
11. `getBonusPlan` with no plan answers 404.
12. `putBonusPlan` needs the cycle's scale snapshot (opened cycles).
13. Bonus SOD: approver is neither the generator nor the editor (403
    `SOD_VIOLATION`); MFA is checked by the route guard first.
14. Certifications: updates (`superseded`, `revoked`, `verify`,
    `expiresOn`) are owner and hr only; employees create for self.
15. Training assignments: an employee may move own assignments to
    `in-progress` or `completed`; a manager may cancel and set due
    dates for self and direct reports; waiving and verifying are owner
    and hr. A completed assignment does not block a new one.
16. The org chart route answers 404 when `rootId` is not an active
    node.
17. `skills.ts` returns an empty scale in the matrix while no skill
    scale is set (writes need one: 422 `SKILL_SCALE_NOT_SET`).
18. Peer nominations need peers enabled (409 `REVIEW_KIND_DISABLED`).
19. Survey groups whose department was renamed show the current name;
    a deleted department would show "Former team" (no deletes exist).
20. Test discipline: Tasks 1 and 4 to 9 had their tests written next
    to or before the code; Task 2's and Task 3's implementation was
    written before their tests (the tests then passed first time). The
    first Task 1 to 3 snapshot was split back into three commits by
    script so each commit holds one task; each was checked with the
    contract tests, typecheck, lines, web i18n, and the conformance,
    leak, tenancy and RLS suites; the full api suite ran on snapshots
    after Tasks 1, 2, 5 and 7 and after the merge.
21. The api suite was run on a copy of the tree (scratchpad snapshot)
    so editing could continue; one early baseline run was spoiled by
    edits made while it read files and was discarded.

## Open concerns

1. Survey anonymity is inside the product only: participation and
   response rows are written in the same transaction, so storage order
   could link them for a database operator (labelled in
   `ANONYMITY_NOTE`). hr sees a live `responseCount` while a survey is
   open (no content).
2. hr can read 360 peer authors (Ruling 8, by design).
3. Appraisal and proposal rows still name the employee; only answers,
   reasons and amounts are sealed. Ratings are plain (Ruling 10).
4. The bonus SIF bucket `otherAllowances` is unsourced (Ruling 12).
5. Kudos reasons for hiding are stored in clear (owner and hr only).
6. Compliance and alerts are computed on read; nobody is notified.
7. Arabic text for the new error codes is marked NEEDS NATIVE REVIEW.
8. A leftover throwaway PostgreSQL from the discarded baseline run
   may still be running from a temp directory under /tmp
   (`payroll-pg-*`, started 06:05); it was not stopped because its
   owner could not be confirmed.

## Independent review needed

- Task 6 (bonus, money): `talent/bonus-*.ts`, `routes/talent-bonus.ts`,
  migration 1006, `tests/bonus*.test.ts`.
- Task 9 (surveys, privacy): `talent/surveys.ts`,
  `talent/survey-answers.ts`, `talent/suppression.ts`, migration 1009.
- Task 4 and 5 (360 and calibration visibility): `talent/review-view.ts`,
  `talent/appraisals.ts`, `talent/reviews.ts`, `talent/calibration.ts`.
- Whole branch (speed ruling), including the leak and tenancy wiring.
