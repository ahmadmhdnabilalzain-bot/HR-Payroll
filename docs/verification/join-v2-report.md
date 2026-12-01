STATUS: DONE

Merge commit: 1cde0c1700e711e0ed436e349dfd700ee28ffa8a (claude/v2-integration dfbdb70 merged into claude/join-v2, based on claude/integration-s2 5dfa9695).
Follow-up commit: 13e39b27 (conformance row for #/people/team/org, see below).

## Conflicts by kind (6 files with conflict markers)
- Page components changed by both lines (4): apps/web/src/okr/CheckIns.tsx, apps/web/src/okr/Person.tsx, apps/web/src/ops/Mine.tsx, apps/web/src/setup/home/SetupHome.tsx
- Tooling (2): apps/web/scripts/e2e-shards.mjs, scripts/check-line-length.mjs
- Data (0 conflicted, unioned by hand): apps/web/tests/unit/ui-conformance.baseline.json (design row `#/people/team/org` added; screens 82 to 83). docs/verification/ui-conformance.latest.json auto-merged with 608 rows and no drops.

## Pages where both sides were combined
- okr/CheckIns.tsx: design markup (StatTile, Card, KrItem); feature Empty compact for the empty due list (same text key).
- okr/Person.tsx: design markup; feature Empty compact for your own empty page, hidden-note text kept for others.
- ops/Mine.tsx: design markup; feature project-task merge (withProjectTasks, featureOn, PROJECT_TASKS) kept; design PhaseChip kept.
- setup/home/SetupHome.tsx: design markup; feature language-aware setupSummary(a, c, lang) kept.
- Auto-merged with feature behaviour kept beside design markup: people/PeopleRecord.tsx (benefits tab and switch), people/Profile.tsx (performance block, PipPanel), home/extra/MyExpenses.tsx (MileageClaimButton), people/moves/Joiners.tsx (PreDayOne), people/appraisal/ManagerPanel.tsx, shell/SignIn.tsx (SSO, SMS code and UAE PASS logic), ui/EverydayTiles.tsx (aria-haspopup on the button).

## Kept old look (feature version kept whole)
None.

## Design look kept, feature visual-only change dropped
- home/EmployeeHome.tsx: design header kept. The feature's PageHead header is gone, including its "Home" breadcrumb (self-link, key home.crumbHome). This removes one visible crumb the feature line added. The controller may want it back.
- people/People.tsx: design header kept. Feature's PageHead header dropped; the design header keeps the same back link (people.back) and title.
- home/OtherRequests.tsx: design paragraph kept; feature Empty compact dropped (same text key).

## Test pairs that disagreed
- ui-conformance ratchet, screen #/people/team/org. The design latest.json measured it under seat sales_manager (flat fails: card shadows; baseline lists flat). The feature latest.json measured it under seat hr (flat passes). The merged page is the design version, so I kept the design row (commit 13e39b27, only that row changed). The controller should re-run the browser audit (pnpm ui:conformance) to confirm the row.
- No other test pair disagreed.

## Checks (real exit codes)
- Baseline on 5dfa9695: pnpm -r typecheck exit=0, 0 error TS.
- pnpm -r typecheck on 1cde0c17: exit=0, 0 error TS.
- rm -rf apps/web/e2e-progress: exit=0. pnpm lines: exit=0 ("line length ok (max 80)").
- apps/web: pnpm vitest run tests/unit: exit=0. Test Files 705 passed (705); Tests 8774 passed, 1 skipped (8775). Run after commit 13e39b27.
- An earlier unit run had one failure (the ratchet on #/people/team/org, fixed in 13e39b27); its ratchet file was re-run alone: 6 of 6 passed.
- packages/contract: pnpm test exit=0. 32 files, 297 tests passed.
- node scripts/e2e-shard.mjs verify: exit=0; no test missing from every shard. Eleven tests show as in more than one shard (devices, quick shard), which is the same on the feature line.
- E2E (preview server on port 4321, E2E_BASE_URL set): no-dead-clicks self-tests (desktop): exit=0, 3 passed. e2e/phone-no-sideways.spec.ts (phone): exit=0, 24 passed.
- Golden files: 0 changed on either side. Allow-list files: 0 changed. No as any, as unknown, @ts-ignore or @ts-expect-error added.
- Not run: the golden shard and the other shards (not in the brief).

## Notes
- The first pnpm install left lucide-react missing (TS2307) after the manifests merged. A second pnpm install --frozen-lockfile fixed it. No lockfile change was needed.
