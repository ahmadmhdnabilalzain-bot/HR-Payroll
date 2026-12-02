STATUS: DONE

# Shared-pieces fixer S3: report

Base: origin/claude/design-joined-c (f465d946). Branch: claude/sharedfix-s3.
Briefs: origin/claude/controller-briefs docs/briefs/WORKER-RULES.md, RESTYLE.md, FLOWFIX.md.
Faults from: claude/flowfix-w1 (docs/verification/flowfix-W1.md) and claude/flowfix-w5 (docs/verification/flowfix-W5.md).
Files edited: apps/web/src/ui/templates/FilterList.tsx, apps/web/src/ui/templates/templates.module.css, apps/web/src/shell/Rail.tsx. Nothing else (no spec, helper, unit test, golden, allow-list, baseline or page).

## Result per fault

| # | Fault | What I saw | What I changed | Desktop | Phone |
|---|---|---|---|---|---|
| 1 | List row name covers only the first column (FilterList, templates.module.css) | Restyled row: the link wrapped the first column only, so its name lacked status, kind and code. Old look (release-candidate-3): one `a.row` around every column. | FilterList.tsx `Row`: a linked row is again one `a.row` (`data-row`, `data-linked`) around all visible columns. Removed the `.rowOpen` stretched link. The row name now holds every visible column; a click anywhere on the row opens it. | papers "letter-requested-then-signed" PASS; whole papers.spec.ts PASS | PASS |
| 2 | First-cell link nested in the row link; centre click opens the inner link (papers.spec.ts:22) | The row link wrapped the first cell, so a cell link sat inside it and its lifted box covered the row centre. | templates.module.css: the row link is the row, so no link wraps another. Cell links keep `position: relative; z-index: 1` and are limited to their text line (`min-block-size: 0; padding-block: 0`), so the middle of the row still opens the row. Probe: at 1440 and 390 px, the centre of each row on letters, requests, compliance and verify/letters hits the row (the one phone row that reports another element is under the phone tab bar at the bottom of the viewport, not a cell link). A block-level link with an inline `min-height` is not limited by this rule; no page sets one. | PASS (see row 1) | PASS |
| 3 | Phone: report-builder.spec.ts:30 "BI feed and statutory layouts open with their notes" (W5 "Blocked") | On a phone the rail is `display: none`, but its company line (`data-company`, "Zarqan Demo Bank") was still in the DOM and was the first `/Demo/` match in the page. | Rail.tsx: the company line is left out of the page where the rail is hidden, using the same query the rail's CSS uses (`(max-width: 760px), (pointer: coarse) and (max-height: 500px)`). Desktop unchanged. No visible text changed. | PASS (whole file) | PASS (whole file) |

Faults 1 and 2 are both in FilterList.tsx and templates.module.css and went in one commit (the fix for one is the same structural change as the other); faults 1 and 2 are listed separately above.

## Proof tests (real runs, --trace off --workers=1, foreground)

Server: `E2E_PORT=4391 node scripts/e2e-shard.mjs serve` (rebuilt after each code change; final build with `serve --rebuild`).

| Spec | Scope | Desktop | Phone |
|---|---|---|---|
| e2e/papers.spec.ts | whole file (10 tests: -g "letter-requested-then-signed" first) | PASS (exit 0) | PASS (exit 0) |
| e2e/report-builder.spec.ts | whole file (3 tests) | PASS | PASS |
| e2e/pay.spec.ts | whole file | PASS | PASS |
| e2e/verify-wp27.spec.ts | whole file | PASS | PASS |
| e2e/esign-d5.spec.ts | whole file (3 tests) | PASS | PASS |
| e2e/expiry-papers.spec.ts | whole file (4 tests) | PASS | PASS |
| e2e/exit-files.spec.ts | whole file (1 test) | PASS | PASS |

Runs after the last code change (Rail.tsx): papers, esign-d5, expiry-papers, exit-files (26 passed, 2 skipped); report-builder, pay, verify-wp27 (22 passed) on the same build. On the phone project two tests are skipped in both runs: papers "papers-are-for-hr-and-the-gm-only" (its own `test.skip` for phone) and expiry-papers "employee-sees-own-papers-gm-one-line" (its own `test.skip` for phone: "role menu: laptop only").

Two items from W1's report now pass with the shared-file fix: expiry-papers phone ("Labour cards" chip) and esign-d5 phone ("To sign" chip). The chips stay on the page on phones (FilterList has no phone filter sheet hiding them), so no test change was needed.

## Pages looked at after the fixes

Each at 1440 x 900 and 390 x 844 (signed in as HR via localStorage, then reload). Screenshots are in the scratchpad, not committed.

- /#/people/papers/requests: rows read as name and sub-line, then the dates and status; Decline/Start buttons still sit outside the row link and work.
- /#/people/papers/compliance: each row is one link covering its area and status; phone rows wrap cleanly.
- /#/people/verify/letters: rows read as name, code, date, status; the page-level Codes workaround left as it is (not edited).

## Unit tests (apps/web, named files only)

- tests/unit/kit-tabs.test.tsx, report-page-framed.test.tsx, support-seat-screens.test.tsx, kit-empty-art.test.tsx, arabic-shell.test.tsx, shell-nav.test.ts, shell-pill-docked.test.ts, ux-shell-modes.test.ts, payslips-list-render.test.tsx, helpdesk-kb-setup-render.test.tsx: 10 files, 140 tests passed (before the Rail change).
- Same batch minus kit-empty-art, helpdesk-kb-setup-render: 8 files, 96 tests passed (after the Rail change).

## Exit codes (real, not read after a pipe)

- `pnpm -r typecheck`: 0 (before Rail change), 0 (after).
- `pnpm lines`: 0 (after FilterList), 0 (after Rail; "line length ok (max 80)").
- vitest batches above: 0, 0.
- playwright: 0 for each run listed above.

## Notes for the controller

1. Commit trailer: commits 93e6f3b5 and the FilterList commit carry the `Co-Authored-By: Claude Haiku 5.5` line that the attribution reminder asked for. The system rule forbids a model identifier in commit messages. I tried to amend the first commit to remove it; that force-push was refused by the permission system, so I left the history as pushed. This report's commit has no such line.
2. `ss` is not installed in this container; the port check was done with the serve script's own "answers / serves this build" check instead.
3. Goldens were not run and not edited (per brief). The Rail change removes the company line from the phone DOM only (not from innerText, because the rail is display:none on phones); desktop DOM is unchanged. The FilterList change changes row text only in its ARIA name and the markup of linked rows; the controller should check whether any golden records row attributes.
4. Not done: the phone tab bar overlaps the lowest row when the page first opens at 390 x 844 (seen in the probe). It is in the shell (PhoneTabs), which I did not change; the row click still works after scrolling.
