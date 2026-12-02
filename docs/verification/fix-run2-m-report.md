STATUS: DONE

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

## Group B: `e2e/b7-finance-switch.spec.ts` (shard `b7-finance`)

### Cause (evidence first)

The app is right; the test's locator is too broad.

- The failing line was the first check of "off by default": Setup home must
  show no "Demo connector" text (`b7-finance-switch.spec.ts`, the Setup check
  before the change). Playwright matched three elements, all on the Setup
  home, all case-insensitive substrings of "demo connectors":
  1. `setup.feature-switches`: "Projects, forecast and demo connectors: on or
     off" (`src/setup/home/summary.ts:115`, added in `91530bab`). This is the
     Feature switches entry itself.
  2. `setup.directory-sync`: "Directory sync: mapping and rules, Demo connectors"
     (`summary.ts:151`, added in `9d3b0ca3`, B8).
  3. `setup.notice-channels`: "Chat and messaging notices, Demo connectors"
     (`summary.ts:154`, added in `9d3b0ca3`, B8).
- Directory sync and chat notices are switched off by default. Their Setup
  rows must stay listed while off: `src/feature-switch/mirror.ts` says a B8
  feature's Setup entry "stays listed while the feature is off" because the
  switch is there. Hiding them would hide the switch, so that is not a leak.
- The accounting connectors (the feature this spec is about) show no demo
  connector on Setup: their rows read "Accounting connectors, off until
  switched on" (`summary.ts:132`) and "Accounting and ERP layouts: map, demo
  run, check" (`summary.ts:108`). Neither contains "Demo connector". The base
  Named connectors page (`#/setup/connectors`) has no demo connector either.
- The B7 spec (`4a46824c`) and the B8 and B10 Setup rows (`9d3b0ca3`,
  `91530bab`) came from separate branches. Their merges put the rows on
  the Setup page that the spec checks; the spec was never run against them.

Decision: narrow the locator to the two accounting rows. No app change.

### What changed (test only: `apps/web/e2e/b7-finance-switch.spec.ts`)

- Lines 43-52 (the "off by default" test), the Setup-home check.
  - Old: `expect(page.getByText("Demo connector")).toHaveCount(0)` on the whole
    Setup page (received 3).
  - New: the Setup list items whose text starts "Accounting connectors" or
    "Named connectors" (expect 2), and no "Demo connector" inside them.
  - The three other checks in the test are unchanged: the connectors page
    (`#/setup/connectors`) and the route checks.

### Exit codes (group B)

- Before the fix, desktop: `npx playwright test e2e/b7-finance-switch.spec.ts
  --project=desktop --workers=1 --trace off`: exit 1, 1 failed
  (`toHaveCount(0)` expected 0, received 3, at the Setup check), 2 passed.
- After the fix, desktop and phone: exit 0, 6 passed.

## Group C: `e2e/c4-webhooks.spec.ts` (shard `setup`)

### Cause (evidence first)

The app is right; the test is out of date.

- Commit `01f5428b` (sec-5, "Fix guessable secrets, tokens and unsafe links")
  made the webhook signing secret random: `newWebhookSecret()` returns
  `whsec_demo_` plus `randomHex(32)` (`src/setup/access/hookSign.ts:21-24`).
  The old form, `demoSecretFor(endpointId)`, derived the secret from the
  endpoint id (`whsec_demo_hook-n<digits>`). Its header comment said the secret
  was "derived from the endpoint id" and "never shown". The sec-5 change is
  stated in its commit message.
- Failure: `expect(secret).toMatch(/^whsec_demo_hook-n\d+$/)`. Received
  `whsec_demo_5cc492b9...` (64 hex characters).
- The endpoint URL assertion (`hook-n\d+`, line 67) is not stale: the endpoint
  id format is unchanged, and the test passes with it.
- Unit tests: no unit test pins the old pattern. `tests/unit/sec5-secrets.test.ts:54-55`
  already asserts `^whsec_demo_[0-9a-f]{64}$` for two calls. `webhook-secret.test.ts`
  and `webhook-demo.test.ts` use `newWebhookSecret()` and `maskSecret()`, so they
  do not depend on a fixed value.

Decision: update the expectation to the new format. No app change.

### What changed (test only: `apps/web/e2e/c4-webhooks.spec.ts`)

- Lines 63-64 (test "add an endpoint: the secret shows once, then only masked").
  - Old: `expect(secret).toMatch(/^whsec_demo_hook-n\d+$/);`
  - New: `expect(secret).toMatch(/^whsec_demo_[0-9a-f]{64}$/);` (prefix, then
    exactly 64 lowercase hex characters), with a comment naming the source.
- The rest of the test already asserts the other two points. The "This secret is
  shown once" text is visible on the add panel, and after Done and the Settings
  tab only the masked `whsec_…<last four>` is visible, with the full secret
  count 0.
- No unit test file touched (none pins the old pattern).

### Exit codes (group C)

- Before the fix, desktop, run with the B7 spec in one command
  (`npx playwright test e2e/b7-finance-switch.spec.ts e2e/c4-webhooks.spec.ts
  --project=desktop --workers=1 --trace off`): exit 1. The C4 spec: 1 failed
  (`toMatch` at the secret check), 5 passed.
- After the fix, desktop and phone: exit 0, 12 passed.

## Final checks

Run from this checkout, in the foreground.

| Check | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | exit 0 (run twice) |
| `pnpm -r typecheck > /tmp/tc.log 2>&1` | exit 0 |
| `rm -rf apps/web/e2e-progress` | exit 0 (removed) |
| `pnpm lines` | exit 0, "line length ok (max 80)" |
| Unit tests | none run: no unit test file was changed |
| `clock-geofence`, `b7-finance-switch`, `c4-webhooks`, run 1 | exit 0, 28 passed (desktop and phone) |
| Same three specs, run 2 in a row | exit 0, 28 passed (desktop and phone) |

The server was `node scripts/e2e-shard.mjs serve` with `E2E_PORT=4290`, on
this checkout's build. It is stopped at the end of the run.

## Notes

- The commits carry the session link and no model name, per the system rule
  on model identifiers in commit messages. The attribution reminder asked for a
  `Co-Authored-By` line naming the model; that line was left out for that reason.
- Nothing under `apps/web/e2e/golden` was touched. No allow-list, baseline or
  skip was added; no test was deleted. Three tests were renamed or re-expected
  (listed above), and their guards are unchanged.
- Not changed, for a follow-up: the geofence strings `ruleFor`, `ruleBlock`,
  `ruleReason`, `ruleFlag` and `noRule` in `src/i18n/en/geofence.ts` are no
  longer used by any component. Removing them is outside these three groups.
- Not changed: `setup.feature-switches`, `setup.directory-sync` and
  `setup.notice-channels` Setup-home descriptions still name "demo connectors".
  They are correct for their rows; see group B.
