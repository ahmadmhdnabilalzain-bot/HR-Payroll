STATUS: DONE

# Flow fix W10: clock-geofence spec (stale helper after the attendance notice change)

Branch: claude/flowfix-w10 (base origin/claude/design-joined-c, e5ba8cd2).
Failing tests (runner s3, docs/verification/runs7/s3.md): the four titles in
e2e/clock-geofence.spec.ts, on desktop and phone.

## Cause

The first-use attendance notice was shortened on purpose (commit 4779e2aa9,
"counsel note moved to Setup"; docs/design/visual-v2/text-changes.md rows 28
and 40). The counsel drafting note ("Provisional wording...") is no longer on
the employee's sheet, and unit test tests/unit/clock-notice-sheet.test.tsx
asserts it is never shown there. The spec helper `clockIn` still waited for
"Provisional wording" and pressed "Agree and continue". The product is right;
the spec helper was stale.

## What was changed

| File | Change |
|---|---|
| apps/web/e2e/clock-geofence.spec.ts (`clockIn` helper only) | Waits for the notice dialog's real heading "Before you log attendance" and its real lead sentence "Logging arrival records the time, and your location is read once." (the default capture mode is photo and location, so the location variant is the one shown). Then presses "Continue with the photo", the photo-mode agree button, in place of "Agree and continue". No other line changed. No assertion removed or loosened. |

No product code changed. Nothing under apps/web/src, ui, shell, nav, demo,
theme or i18n was touched. No golden file, allow-list, baseline, or unit test
was edited.

## Results on the new build (own server, port 4311)

| Test | Desktop | Phone |
|---|---|---|
| switch-off-keeps-the-default-clock-in-story (line 63 now) | pass | pass |
| geofence-180m-outside-is-refused-when-company-refusal-is-on (76) | pass | pass |
| an-outside-clock-in-is-flagged-for-hr-while-refusal-is-off (104) | pass | pass |
| the-register-filters-outside-the-site-with-a-count (145) | pass | pass |
| work-sites-page-is-reachable-by-hr-only (131, not in the runner's list) | pass | pass |

Whole file e2e/clock-geofence.spec.ts: desktop 5 passed, phone 5 passed.
Also e2e/clock.spec.ts (same sheet), desktop and phone: 20 passed (10 each).

Note: the line numbers moved by about +9 after the helper grew; the titles are unchanged.

## Other checks (real exit codes)

- `pnpm -r typecheck`: exit 0
- `pnpm lines` (line length max 80): exit 0
- `pnpm vitest run tests/unit/clock-notice-sheet.test.tsx tests/unit/clock-notice-setup.test.tsx`: exit 0 (2 files, 13 tests)
- Playwright desktop, clock-geofence: exit 0
- Playwright phone, clock-geofence: exit 0
- Playwright clock.spec.ts (both projects): exit 0

## Not done / out of scope

- The runner's four WebKit failures in e2e/devices.spec.ts are launch errors
  (no WebKit binary here), not product failures; not touched.
- No pull request. No deploy.
