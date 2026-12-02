STATUS: NOT DONE: work in progress (group A being written)

# Fix run 2 (m): three groups of failing browser tests

Branch `claude/fix-run2-m`, from `claude/integration-final` at `fbbe732e`.
Preview server: `E2E_PORT=4290` (never 4173), built from this checkout.
Runs: one Playwright worker, `--trace off`.

## Group A: `e2e/clock-geofence.spec.ts` (shard `time`)

### Cause (evidence first)

The app is right; the test is out of date.

- Commit `54e74ac9` ("Geofence: web uses the one in-fence rule; one refusal
  setting", merged in `ee9c77cb`) deliberately removed the per-site rules
  (`block`, `reason`, `flag`) and the "Rule for {site}" select. The commit
  message says: "One company refusal setting (off by default), switched on
  the geofence Setup row. The work-sites page keeps sites and the demo
  location only." `src/clock/WorkSites.tsx:8-12` says the same.
- The refusal control moved to the Setup row: `src/feature-switch/FeatureRow.tsx:48-56`
  (`data-testid="geo-refuse"`, label "Refuse outside the site: off (turn on)"
  from `src/feature-switch/words.ts`). The work-sites page has no such
  control. Error context of the failed run: `waiting for getByTestId('geo-refuse')`
  on `#/time-off/work-sites`; the page snapshot shows only the status line,
  the demo-location select and the three sites.
- `src/clock/geo-rules.ts` `decideClockIn`: outside is recorded and flagged
  when the setting is off (the default), refused when on. With the rule gone,
  no reason is asked for when the geofence is on (`src/clock/Sheets.tsx`
  `needAway = !geoOn && ...`).
- The three failing tests depended on the removed rule or the moved control:
  - `geofence-180m-outside-is-refused-when-company-refusal-is-on`: clicks
    `geo-refuse` on the work-sites page (moved to the Setup row).
  - `a-reason-rule-asks-for-a-reason-before-the-clock-in`: selects "Rule for
    Head office" (removed); expects a reason field (removed).
  - `the-register-filters-outside-the-site-with-a-count`: selects "Rule for
    Head office" = "Allow and flag for HR" (removed). The default already
    allows and flags.
- The "switch-off", "work-sites-page-is-reachable-by-hr-only" tests still pass
  and are unchanged.

- A fourth stale expectation, found on rerun: all three tests (and the
  refusal test) assert "You are outside Head office, 50 to 200 m away." The
  app says "200 to 500 m away". The app is right. `demo-fix.ts` (comment at
  line 25, unchanged since `028e685e` and already present at the spec's own
  commit `b9f06a88`) places `hq-180m` at the head office radius (150 m) plus
  180 m north of the centre, about 330 m from the centre. The band is
  measured from the centre (`geo-rules.ts` `checkAgainst`), and 330 m is in
  the 200 to 500 m band. No radius of 20 m or more could give 50 to 200 m, so
  the expectation was an arithmetic error in the test from the start.

Decision: update the tests to the equally specific new behaviour. No app
change.

### What changed (test only: `apps/web/e2e/clock-geofence.spec.ts`)

1. Refusal test, now `geofence-180m-outside-is-refused-when-company-refusal-is-on`
   (line 67). It switches refusal on at the geofence row of Feature switches,
   not on the work-sites page (lines 70-77).
   - Old: `getByTestId("geo-refuse")` on `#/time-off/work-sites`, `aria-pressed` true.
   - New: the row's button "Refuse outside the site: off (turn on)" clicked,
     then "Refuse outside the site: on (turn off)" with `aria-pressed` "true".
   - Distance line: "50 to 200 m away" becomes "200 to 500 m away" (line 85).
2. Reason rule test, renamed `a-reason-rule-asks-for-a-reason-before-the-clock-in`
   to `an-outside-clock-in-is-flagged-for-hr-while-refusal-is-off` (line 95).
   The per-site rule and its reason are gone (the one in-fence rule), so the test
   now asserts the new default: outside is allowed, flagged ("This will be
   flagged for HR."), no reason field, confirm enabled, "You are working.".
   - Old: select "Rule for Head office" = "Ask for a reason, then flag"; reason
     field required; confirm disabled until a reason is chosen.
   - New: no rule; reason field count 0; confirm enabled after the photo.
   - Distance line changed as above (line 108).
3. Register test `the-register-filters-outside-the-site-with-a-count` (line 136):
   - Old: selects "Rule for Head office" = "Allow and flag for HR" first.
   - New: no rule step (the default already allows and flags). Adds
     `1 flagged for HR` (line 154), the outcome the rule used to name.

Not changed: `switch-off-keeps-the-default-clock-in-story` and
`work-sites-page-is-reachable-by-hr-only`. Neither reads the removed control.

### Exit codes (group A)

- Before the fix, desktop: `npx playwright test e2e/clock-geofence.spec.ts
  --project=desktop --workers=1 --trace off`: exit 1, 3 failed (the refusal,
  reason and register tests), 2 passed.
- After the fix, desktop and phone (no `--project`): exit 0, 10 passed. The
  twice-in-a-row runs are in the final section.
