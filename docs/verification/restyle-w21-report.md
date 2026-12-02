STATUS: NOT DONE: all 10 folders restyled in code; screenshots, visual review, conformance rows and self-tests not done

# Restyle report, w21 (Visual v2)

Branch: claude/restyle-w21. Base: claude/join-final at e11d7b85.
Brief: docs/briefs/RESTYLE.md and RESTYLE2.md on claude/controller-briefs.

## Folders (in brief order)

| # | Folder | State |
|---|---|---|
| 1 | review360/ | done, pushed (5881a441) |
| | 2 | resign/ | in progress |
| | 3 | exitdocs/ | in progress |
| | 4 | bulkexit/ | in progress |
| | 5 | suspension/ | in progress |
| | 6 | warnings/ | in progress |
| | 7 | hrflags/ | in progress |
| | 8 | second-step/ | in progress |
| | 9 | workflow/ | in progress |
| | 10 | security-review/ | in progress |

## review360/

| Screen | File | Kit used | Done |
|---|---|---|---|
| #/review360 | Cycles.tsx | Card (container) | yes |
| #/review360/cycle/<id> | CyclePage.tsx | Card (container) | yes |
| #/review360/subject/<c>/<id> | SubjectPage.tsx, Raters.tsx, ResultView.tsx | Card, SectionHeader, Card informational | yes |
| #/review360/requests | Requests.tsx | Card (container) | yes |
| #/review360/give/<c>/<id> | Give.tsx | Card | yes |
| #/review360/ninebox/<id> | NineBoxTab.tsx | Card, SectionHeader | yes |

- Strings added: none. Tests changed: none (review360-requests and review360-logic unit tests pass unchanged).
- The 360 requests page keeps its refusal for IT and read-only seats and its full empty state.
- Checks: `pnpm -r typecheck` exit 0; `pnpm lines` exit 0; unit tests (review360-requests, review360-logic, kit-container) 38 passed; e2e/review360.spec.ts 11 passed on desktop and 11 passed on phone.
- Screenshots: docs/design/visual-v2/restyle/w21/review360-*-1440x900.jpg and -390x844.jpg (subject, requests, list).
- Conformance rows (apps/web/tests/unit/ui-conformance.baseline.json) not changed; the measures were not re-run.

## E2E results (owned pages, against this branch's build)

Specs: resign, exit-settlement, exit-sign, exit-files, bulk-settle,
suspension, warnings, demo-warnings, second-step, security-review,
workflow-builder, checks-wp, golden-text.

- Desktop: 22 passed, 3 failed.
- Phone: 5 passed, 3 failed.

Failures, checked against the base branch (claude/join-final e11d7b85):

| Test | This branch | Base branch |
|---|---|---|
| golden-text: demo bank text, hr (desktop) | fails | fails (same) |
| golden-text: demo bank text, gm (desktop) | fails | not run on base |
| exit-files (desktop) | fails | not run on base |
| exit-files (phone) | fails | fails (same) |
| security-review hr (phone) | fails | fails (same) |
| security-review it (phone) | fails | fails (same) |

The golden-text failures show rail labels and lines from pages
outside these folders. No golden file was edited.

Not yet done: screenshots of the restyled screens at 1440 and 390 px,
and a visual review of each; the ui-conformance rows; the
phone-no-sideways and no-dead-clicks self-tests on the new markup.
