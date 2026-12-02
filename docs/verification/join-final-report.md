STATUS: DONE

# Join final: claude/integration-final + claude/v2-integration on claude/join-final

## Merged commits
- Base: fbbe732e (claude/integration-final, feature line).
- Step 1: 0e121ca7 (claude/v2-integration, design line) merged with --no-ff as bf56f93c.
- Conflict-fix commit: 1b176690 (restores the `scenarios` quick shard dropped during the e2e-shards resolution; `e2e-shard verify` failed without it).
- Step 2: claude/v2-walkfix-b (f8ef35a6) NOT merged. Its docs/verification/v2-walkfix-b-report.md does not exist on that branch, so it is not "STATUS: DONE". Not waited for.

## Conflicts by kind (12 files, 17 hunks)
- Tooling (2): apps/web/scripts/e2e-shards.mjs (union of feature b7-finance shard and design phone-sideways and phone-clock-bar shards; scenarios kept once); scripts/check-line-length.mjs (feature comment kept).
- Pages changed by both lines (9): books/recurring/Page.tsx, clock/ClockLog.tsx, clock/Sheets.tsx, okr/CheckIns.tsx, okr/Person.tsx, ops/Mine.tsx, recruiting/Board.tsx, reports/builder/Builder.tsx, setup/home/SetupHome.tsx.
- Test (1): tests/unit/tenants-three.test.tsx.

Auto-merged with no conflict: pnpm-lock.yaml, App.tsx and the other design or feature files.

## Pages where both sides were combined (design markup, feature behaviour kept)
- okr/CheckIns.tsx: design StatTile/Card/KrItem markup; feature Empty compact for an empty due list. Same resolution as join-v2 (KrItem renders the same link, owner/date line, mask and bar as the feature KrRow).
- okr/Person.tsx: design markup; feature Empty compact for an empty own page; feature hidden-note text for other viewers; feature read-only switch on the draft button kept. Same as join-v2.
- ops/Mine.tsx: design markup; feature project-task merge (withProjectTasks, featureOn("projects")) and its imports kept. Same as join-v2.
- setup/home/SetupHome.tsx: design Card grid; feature language-aware setupSummary(a, c, lang) kept. Same as join-v2.
- books/recurring/Page.tsx: design Template row and kit components. Feature kept: run list with reversal (planReversal, runJournal, reverse, reversalOpen, RUN_WORDS, no-runs empty state), seed-template filter (seedShownFor, isSeedId), ledger-number per run (ledgerSeq), onNote refusal message. Feature's recurReverseKey import kept.
- clock/ClockLog.tsx: design rows (LinkItem, Avatar) and design settings card. Feature kept: outside-the-site filter and counts (HR, geofence on), where() site wording, HR flag text, override note line, geofence override button, override sheet and saveNote.
- clock/Sheets.tsx: design NoticeSheet (consent choices, ACTION_WORD) kept. Feature kept: geofence in CaptureSheet (demo fix select, geo text, refuse and request-correction, flag note, geoFields and gaps passed to onRecord), placeWords with translation function, DEMO_FIXES and FIX_WORD. Design's ACTION_WORD replaces WORD.
- recruiting/Board.tsx: design board markup (m.board, m.col). Feature kept: custom hiring stages (customFor, StageColumns) when the hiring-stages switch is on.
- reports/builder/Builder.tsx: design file; feature's amountsHidden(ctx.state) import and hide line kept.

## Feature-only pages left in the old look (not restyled, per the rules)
Component files that exist on the feature line and not on the design line (180 .tsx files; test files excluded). By module, grouped:
- perf/feedback, perf/competency, perf/pip, perf/values, perf/switches, talentx/devplan, talentx/succession, engage/polls, engage/points, engage/xtra, setup/security, setup/access, b6/switches, desk/bonus
- videomeet, verifyorders, streaks, sso, shell (UaePassSignIn, SmsCodeStep), readersync, projects, preboarding, pension, notice-channels, mileage, locationtrail, jobboards, internaljobs, hirestages, hireplus, forecast, finswitch, filedrop, feature-switch, esign-provider, einvx, directory-sync, demo-connectors, connectors, clock (WorkSites, GeofenceReview, GeoGate), candtags, candidateportal, benefits, bankchan, acct-split, recruiting/panels, intel/* (feature changes only: pay/lattice, people/whistle)

## Expectations and fixtures changed (with reasons)
- apps/web/tests/unit/tenants-three.test.tsx (T9): the tile list the feature line expected (points, polls, recognition, resignations; length 6) and the design line expected (my-checkins, my-purchase, recognition, resignations; length 6) both hold on the merged registry. The merged expectation lists all six visible-to-filter tiles (my-checkins, my-purchase, points, polls, recognition, resignations) and total length 8. Reason: both sides added tiles; neither removed any.
- apps/web/tests/unit/team-status.test.ts: the design-line test builds a ClockDraft with distanceM, which the feature line replaced with distanceBand, geoOutcome and geoFlagged. Fixture now uses distanceBand: null, geoOutcome: null, geoFlagged: false (an ordinary clock-in with no geofence, same meaning). Reason: type error TS2353.
- ui-conformance baseline: no conflict, no entries added beyond the union.
- No test was weakened, skipped or deleted. No golden file or allow-list touched. No money figure changed.

## Checks (real exit codes)
- pnpm install --frozen-lockfile: exit 0.
- pnpm -r typecheck: exit 0 (0 TS errors, after the team-status fixture fix).
- rm -rf apps/web/e2e-progress; pnpm lines: exit 0 ("line length ok (max 80)").
- Unit files the merge touched (team-agree, module-flags, team-status, builder-ui, clock-notice-sheet, clock, tenants-three): 8 files, 105 tests passed.
- apps/web pnpm vitest run tests/unit: exit 0. 755 test files passed; 9342 tests passed, 1 skipped (9343).
- packages/contract pnpm vitest run: exit 0. 36 files, 321 tests passed.
- node scripts/e2e-shard.mjs verify: exit 0 (after restoring the scenarios shard; before that it was exit 1).
- e2e preview server on port 4731 (E2E_PORT 4731, not 4173): started, exit 0, serving this build.
- e2e/phone-no-sideways.spec.ts, phone project: exit 0, 24 passed.
- e2e/no-dead-clicks.spec.ts, desktop: NOT DONE. The run was stopped at about 205 tests after 10 failures. Failing tests (all in the no-dead-clicks spec, desktop):
  - hr: nothing that looks pressable is dead [dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice]
  - hr: every link on the role's pages opens a page [same group]
  - hr: nothing that looks pressable is dead [intel] (and the najma, mirsal, elnilein variants)
  - hr: nothing that looks pressable is dead [leaveadv+loanask+mailmerge+me]
  - hr: nothing that looks pressable is dead [parttime+payables+payelements]
  - hr: nothing that looks pressable is dead [people 1/2] and [people 2/2]
  - gm: nothing that looks pressable is dead [dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice]
  - gm: every link on the role's pages opens a page [same group]
  - gm: nothing that looks pressable is dead [intel]
  Detail for hr [intel]: the flagged elements are tiles on the feature-line intel hub (#/intel/merge, step-up, routing, survey, one-on-one) and alumni list rows. They carry a link href but render as non-link cards, so the check treats them as pressable and dead. The design line did not change apps/web/src/intel (the only intel changes come from the feature line: pay/lattice and people/whistle). The cause is the design line's tile rules applied to feature-only intel markup, not a merge conflict. Not yet fixed. Options: make these tiles real links (StatTile href) or flat informational tiles; the feature pages need a restyle pass or a targeted fix.
  Not investigated: the other groups above.
- Not run: the other e2e shards and golden (not in the brief). The golden files and allow-lists are unchanged.

## What remains
1. Fix the no-dead-clicks failures (intel tiles and alumni rows; the dedbasis/doc, leave/loan, parttime/payables and people groups) or get the design owner to rule on them. Then rerun the desktop no-dead-clicks spec in full.
2. Decide whether to merge claude/v2-walkfix-b when it has a DONE report.
3. Restyle feature-only pages (listed above).

## Join 3

walkfix-c was NOT merged: it never reported STATUS: DONE. Its latest report (8ea13ac7) says "NOT DONE: group B skipped". The 90-minute window from the end of the dead-click work closed at 05:39 UTC. Per the brief, this join finishes without it.

### Dead clicks (desktop no-dead-clicks, bank tenant)
Walk: slices of `--grep "spec.ts <role>: "` with `--shard=K/N`, `--workers=1`, `--trace off`, preview server on port 4731 (the build was rebuilt after each fix).
- First full pass, before the fixes: hr 6 slices (2, 3, 4 failed), gm 6 slices (2, 3, 4 failed), manager 3 slices (all passed), employee 2 slices (1 failed), it 2 slices (both failed).
- After the fixes, all of those slices passed (exit 0), except the IT slices which needed two further fixes (below).

Dead elements found, and the fix at source (file:line):
- #/docread, Drafts (0) card: empty state, no control. `container` on the card (docread/List.tsx:112).
- #/directory-sync/setup, "Open run" and "Open log": both go to pages that answer "not on for your company" while the switch is off. The links now render only while the switch is on (directory-sync/SetupPage.tsx:~153).
- #/intel/alumni, matches card: information only. `informational` (intel/people/Alumni.tsx:44).
- #/intel/merge, "Your drafts" card: empty state. `container` (intel/workforce/OrgMerge.tsx:74).
- #/intel/one-on-one, "Meetings held" card: information only. `informational` (intel/ops/OneOnOnePage.tsx:77).
- #/intel/routing, "The live sign-offs" block: information only. `informational` on the Block (intel/governance/RoutingPage.tsx:52; Block prop in intel/governance/bits.tsx).
- #/intel/step-up, "Requests" block: rows may open a request. `container` (intel/governance/StepUpPage.tsx:67).
- #/intel/survey, "Why people left" card: information only. `informational` (intel/people/Survey.tsx:60).
- #/intel/concerns, "Concern cases" table card: information only. `informational` (intel/people/Concerns.tsx:80).
- #/mailmerge, "Your templates" card: empty state. `container` (mailmerge/Library.tsx:62).
- #/payelements, "The next pay run" card: switch off, text only. `container` (pay/elements/ElementsView.tsx:~148).
- #/people/growth/appraisals (overview and outcomes), "Progress" panel: information only. `informational` on Panel (people/appraisal/pieces.tsx:14, OverviewTab.tsx:95).
- #/people/recruiting/reports, four headline figures: information only. `flat` StatTile (recruiting/Reports.tsx:81-90).
- #/people/talent/skills, three headline figures: information only. `flat` StatTile (people/talent/Skills.tsx:40).
- #/people/safety/iloe, person rows: a named person with no link. Rows link to the person's record through FilterList rowHref (people/safety/Iloe.tsx).
- #/intel-pay/lattice (employee), grade cards: the source says "information only" and they hold no control. `informational` (intel/pay/lattice/Lattice.tsx:99).
- #/home, #/monitor/rules, #/setup/more/whatsapp (IT), a Webhooks link to #/setup/connections/hooks that answers "This page does not exist". The hook gate refuses IT (HOOK_SEATS is hr and gm). Fix: the setup.hooks area is `roles: ["hr","gm"]` and `noIt: true` (nav/areas/setup-access.ts:39), and the phone More list for IT drops it (nav/phone.ts). The IT Home Webhooks tile, which has no link for IT, now carries data-static (home/ItHome.tsx Tile).

No exclusion, allow-list entry, spec or helper change was made. e2e/golden was not touched.

### Merges
- claude/v2-walkfix-b (STATUS: DONE), merged with --no-ff as 2d8a96e0. Two conflicts:
  - apps/web/src/demo/data/people.ts: HEAD takes countDays from the engine (leave-days). walkfix-b also defined a local countDays. Resolution: keep the engine's countDays (one rule) and add walkfix-b's skippedDays, using the same rule, with the imports it needs (addDays, daysBetween from the engine; isHoliday, isWorkingDay from demo-data). walkfix-b's local countDays is dropped.
  - apps/web/src/reports/screens/Audit.tsx: walkfix-b shows the audit trail newest first; HEAD hides pay rows for a support seat. Resolution: the newest-first list is built first, and the support-seat filter is applied to it.
- The merge commit against its first parent: 91 files, no deletions.
- walkfix-c: not merged (see above).

### Expectations and data changed (with reasons)
- No test file was edited or weakened.
- apps/web/e2e/leak-routes.d/setup-access.json and leak-routes.t/{elnilein,mirsal,najma}.json: the IT walk no longer lists #/setup/connections/hooks, because IT cannot open it. Regenerated with LEAK_ROUTES_WRITE=1; the diff was checked (only IT's hooks entry was removed; HR and GM keep it). The writer also deleted e2e/leak-routes.s/pay-extras.json, which it does not generate, so that file was restored from git.
- apps/web/src/nav/phone.ts: the IT More list drops setup.hooks, so the count still matches the 8 to 10 rule (phone-round.test.ts).

### Checks (real exit codes, final code)
- no-dead-clicks, desktop, bank tenant: hr 1-6 and gm 1-6 exit 0; manager 1-3, employee 1-2 and it 1-2 exit 0 (their last fix was re-run green).
- pnpm install --frozen-lockfile: exit 0.
- pnpm -r typecheck: exit 0.
- rm -rf apps/web/e2e-progress; pnpm lines: exit 0 ("line length ok (max 80)").
- apps/web pnpm vitest run tests/unit --shard=1/2: exit 0 (381 files passed; 4871 tests passed, 1 skipped).
- apps/web pnpm vitest run tests/unit --shard=2/2: exit 0 (381 files passed; 4519 tests passed).
- packages/contract pnpm vitest run: exit 0 (36 files, 321 tests).
- node scripts/e2e-shard.mjs verify: exit 0.
- e2e/phone-no-sideways.spec.ts, phone project: exit 0 (24 passed).
- e2e/no-dead-clicks.spec.ts, desktop, self-tests: exit 0 (3 passed).

### Not done or not verified
- The dead-click slices for hr and gm were re-run on the final build after the walkfix-b merge: hr 1-6 and gm 1-6, all exit 0 (hr 21+21+21+20+20+20 passed; gm 21 in each slice).
- Golden walk and leak-bank-hidden were not run. The money figures are covered by the unit suite, which passed, but the golden and the figure proof were not checked here.
- Other e2e specs were not run, including any that expect the old audit order (walkfix-b changed it to newest first).
- walkfix-c (group A merged, group B skipped) is not in this branch.
