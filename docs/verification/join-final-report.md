STATUS: IN PROGRESS (join 3: no-dead-clicks fixes, rerunning the failing HR and GM slices; then merge walkfix-b and walkfix-c)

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

### Dead clicks (desktop no-dead-clicks, bank tenant, roles hr and gm)
Walk: 6 slices per role (`--grep "spec.ts <role>: " --shard=K/6`), one at a time, port 4731.
First full pass: HR slices 1, 5, 6 passed; 2, 3, 4 failed. GM slices 1, 5, 6 passed; 2, 3, 4 failed.

Dead elements found (page | element | why | fix):
- #/docread, Drafts (0) card (`div._card_`): empty-state card with no control | `container` on the card (docread/List.tsx).
- #/directory-sync/setup, "Open run" and "Open log" links: they go to pages that answer "not on for your company" while the switch is off | links rendered only when the switch is on (directory-sync/SetupPage.tsx).
- #/intel/alumni, matches card rows: information only | `informational` (intel/people/Alumni.tsx).
- #/intel/merge, "Your drafts" card: empty state | `container` (intel/workforce/OrgMerge.tsx).
- #/intel/one-on-one, "Meetings held" card: information only | `informational` (intel/ops/OneOnOnePage.tsx).
- #/intel/routing, "The live sign-offs" block: information only | `informational` on Block (intel/governance/RoutingPage.tsx, bits.tsx Block prop).
- #/intel/step-up, "Requests" block: rows may open a request | `container` on Block (intel/governance/StepUpPage.tsx).
- #/intel/survey, "Why people left" card: bars, information only | `informational` (intel/people/Survey.tsx).
- #/intel/concerns, "Concern cases" table card: information only | `informational` (intel/people/Concerns.tsx).
- #/mailmerge, "Your templates" card: empty state | `container` (mailmerge/Library.tsx).
- #/payelements, "The next pay run" card: switch off, text only | `container` (pay/elements/ElementsView.tsx).
- #/people/growth/appraisals (overview and outcomes), "Progress" panel: information only | `informational` on Panel (people/appraisal/pieces.tsx, OverviewTab.tsx).
- #/people/recruiting/reports, four headline figures: information only | `flat` StatTile (recruiting/Reports.tsx).
- #/people/talent/skills, three headline figures: information only | `flat` StatTile (people/talent/Skills.tsx).
- #/people/safety/iloe, person rows: named people with no link | rows link to the person's record via FilterList rowHref (people/safety/Iloe.tsx).

No exclusion, allow-list entry or spec/helper change was made. The golden directory was not touched.

### Expectations changed
None so far.

### Checks
(to be filled at the end)
