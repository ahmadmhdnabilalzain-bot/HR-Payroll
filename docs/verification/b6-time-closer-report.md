# B6 time: closer report (2026-12-01, updated after the second integration merge)

**NOT READY.** Open items, exactly:
1. Golden text FAILS (hr and gm). Added: `#/forecast`, `#/projects/pj-credit` and
   their text from the integration branch. Removed: lines on `#/books/recurring`
   and `#/desk/building` (integration). No B6 line in either diff. Not fixed
   here: the golden files are the integration's and must not be edited by B6.
2. Web unit suite: 8402 passed, 1 failed: `ui-conformance` "no screen breaks a
   rule its baseline entry does not allow" on `#/books/recurring: empty`, an
   integration regression. Baseline not loosened.
3. Setup summary Arabic not done (the table is English-only; shared change).
4. Native review of all B6 Arabic strings not done.
5. Shards not run: core, pay, people, requests, intel, reports, setup, sweeps,
   session, ledger and others. Time shard: 150 pass, 6 fail (4 devices need
   WebKit, not installed here; planning-wp25 contrast; time-finish contrast).
6. Payables property flake: `tests/unit/payables-rules.test.ts`, "holds the
   invariants over any run of steps", failed once with seed **-348361370**, path
   `128:5:6:6:10:13:14` (fast-check). It passed in later runs, so it is intermittent.

Done on this head: merge of `origin/claude/integration-s2` at 352fd678 (clean);
typecheck 0 errors; lines ok; engine 1729 passed; leak-bank-hidden with B6
switches on 18/18; B6 specs phone 16/16 and desktop 16/16 (both mileage phone
cases run, none skipped); blank-bank 77/77; blank-ratchet 242 pass, 8 fail, 2 not
run (earlier head, integration routes); money in whole fils and masked under
Hide amounts; British-spelling grep clean on B6 words.

## 1. Features and what is built

| Feature | Built | Switch | Page (URL) |
|---|---|---|---|
| Live biometric reader sync (readers) | Demo reader, sync, retry, sync log, match handoff | `readersync` "Biometric reader sync", off | `#/readers`, `#/readers/runs` |
| Continuous location punching (trail) | consent, retention, day trail, HR people list | company switch, off | `#/trail/setup`, `#/trail/people`, `#/trail/me` |
| Attendance streaks and team board (streaks) | streak logic, badges, two switches | `streakOn` and `boardOn` (board needs streaks), both off | `#/streaks/setup`, `#/streaks/team` |
| Mileage claims from distance (mileage) | setup, Demo distance connector, claim sheet on My expenses | "Mileage claims from distance", off | `#/mileage/setup`, My expenses |
| Time switches (b6) | one page holding nothing new; a planned area | none | `#/b6` (URL only) |

Gate: `apps/web/src/b6/gate.ts` mirrors the four switches for navigation.
With a switch off, its areas leave navigation, All pages and search
(`b6AreaOn` in `nav/registry.ts`). Each B6 page reached by URL shows its own
"switched off" state and holds its own switch.

## 2. Gates on this head (real runs)

- `pnpm -r typecheck`: exit 0, zero `error TS` lines (after `pnpm install`
  from the merged lockfile).
- `pnpm lines`: "line length ok (max 80)".
- Web unit suite `apps/web` `npx vitest run tests/unit`: 620 files,
  7554 passed, 1 skipped, **1 failed**. The failure is
  `tests/unit/ui-conformance.test.ts` "no screen breaks a rule its baseline
  entry does not allow": `#/books/recurring: empty`. The same page lost its
  "No recurring journal yet." golden line on the integration branch too, so
  the empty page is a regression in the integration code. Not changed here:
  the baseline was not loosened.
- Engine suite `packages/engine`: 120 files, 1729 passed, 0 failed.
- Golden text `e2e/golden-text.spec.ts` (desktop, not rewritten): hr FAILED,
  gm FAILED. The diff is the same on the integration branch built on its own
  (checked in a separate worktree): added `## #/forecast` and its text;
  removed lines on `#/books/recurring` and `#/desk/building`. **No B6 text
  appears in either diff.** With the B6 switches off the B6 pages add no
  golden lines. The golden files are identical to the integration branch.
  No golden file was edited.

## 3. E2E (built app on port 4399, one worker)

- B6 specs (reader-sync, location-trail, streaks, mileage): desktop 16
  passed; phone 16 passed. No skips. The two mileage tests that were
  laptop-only now run on the stored sign-in (`signAs`), on both widths.
- `leak-bank-hidden` (Hide amounts, every seat), with the B6 switches on
  and the switched-on routes walked: 18 passed, 0 failed (run on the final
  merged head). The walk turns the four B6 switches on as HR from the
  switches page `#/b6` (`switchOnB6` in `e2e/leak-scan.spec.ts`) and reads
  `e2e/leak-routes.s/b6.json`, which includes the mileage claim sheet on My
  expenses. Money fields are read-only while amounts are hidden, which is
  the intended masking; the mileage rate is typed on the Setup page only
  while amounts are shown.
- `blank-bank`: 77 passed, 0 failed.
- `blank-ratchet`: 242 passed, 8 failed, 2 did not run (the shard hit its
  40-minute limit). The failures are on integration routes (resignations,
  review 360, photo privacy, part-time leave, suspension, warnings, WFH
  agent). None is a B6 page. Not investigated further.
- `time` shard: 150 passed, 6 failed, 24 skipped. Four failures are the
  devices spec, which needs the WebKit browser this sandbox does not have.
  One is `planning-wp25` (an accessibility contrast violation in a planning
  page). One is `wfh-agent` (strict-mode error: two dialogs open at once).
  The earlier `time-finish` contrast failure did not recur. None is a B6 spec.

## 4. Changes in this session (for the reviewer)

- `apps/web/src/b6/gate.ts`: the switch mirror and the area gate. The
  section map is empty on purpose (pages show their own off state).
- `apps/web/src/b6/switches/`: the Time switches page (planned area, not in
  navigation: golden stays unchanged).
- `apps/web/src/nav/registry.ts`: URL fallbacks for the `readers` and `b6`
  sections (before this, any seat could open them by URL).
- `apps/web/src/locationtrail/areas.ts`: all three areas live and gated (two
  were `planned`, so their URLs fell through to "open" for every seat).
- `apps/web/src/streaks/`: areas registered; `setup.streaks` refused to IT.
- `apps/web/src/readersync/areas.ts`: the readers page opens to HR and GM as
  well as IT (see decisions).
- `apps/web/e2e/mileage.spec.ts`: the phone-only and laptop-only skips are
  gone; signs in with the stored session the reader spec uses.
- `apps/web/e2e/leak-scan.spec.ts`: `switchOnB6` (switches page) in both
  walks. The same branch also carries a per-page version of this step from
  an earlier session; the remote's version was kept after the merge.
- `apps/web/e2e/leak-routes.s/b6.json`: generated by the writer
  (`LEAK_ROUTES_WRITE=1`), including `#/b6`.
- Tests: `tests/unit/b6-refusal.test.ts` (45 refusal-by-URL checks, each fails
  if the guard is removed); `tests/unit/leak-routes.test.ts` (B6 files
  mapped, B6 switches mirrored in the switched-on writer);
  `tests/unit/locationtrail.test.ts` (default story checked through the gate);
  `tests/unit/readersync.test.ts` (role expectation); kernel expectation files
  for `b6` and `streaks`.
- Merge of `claude/integration-s2`: conflicts in `demo/state.tsx`,
  `nav/registry.ts` and `views.tsx` resolved by keeping both gates;
  `docs/verification/ui-conformance.latest.json` taken from this branch and
  regenerated with `node scripts/ui-conformance.mjs --json ...`.

## 5. Decisions (business-visible)

- Readers page open to HR and General manager (read); the health tile and the
  run log stay with IT. Accepted by the controller.
- Off-state B6 pages are reached by URL and say "switched off". Navigation
  does not show them.
- The Time switches page is not in navigation, so the default story adds no
  lines.

## 6. Not done, and why

- Setup summary Arabic: not done. The whole Setup summary table
  (`setup/home/summary.ts`) is English-only; Arabic needs a language-aware
  summary, a shared-code change outside this branch.
- Native review of Arabic: none of the B6 Arabic strings has been reviewed.
- Full British-spelling pass over every new string: a grep over the B6 words
  found no US spellings and no banned words ("approved", "certified",
  "compliant"). "licence" is the British noun. A full read-through was not done.
- Hide amounts with the switches on: proven by the walk (18 of 18), but the
  walk checks what it visits, and the leak list is generated with the
  switches off plus the B6 switch-on file.
- `pnpm` shard coverage: `core`, `pay`, `people`, `requests`, `intel`,
  `reports`, `setup`, `sweeps`, `session`, `ledger` and the rest were not run.
  Only `time`, `blank-bank`, `blank-ratchet`, `leak-bank-hidden` and the golden
  text were.
- Blank-ratchet's last two cases did not run (40-minute limit).
- Refusal tests check the route guard (`mayOpen`, `mayOpenPage`,
  `mayOpenBoard`), not every rendered page for each seat.
- Integer fils: the mileage rate is kept as whole fils; a full audit of every
  money value on the new pages was not done beyond the hidden-amounts walk.
- Not merged; no pull request; not deployed.
