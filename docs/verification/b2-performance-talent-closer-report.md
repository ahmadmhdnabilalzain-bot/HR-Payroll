Status: NOT READY: web unit suite 1 failed (ui-conformance ratchet: #/books/recurring, HR, empty; integration-s2 allow-list change); blank-ratchet not green (integration-s2: #/review360/requests and #/books/recurring blank for finance_officer and HR; 243 passed, 8 failed, then timed out at 40 min); golden hr and gm not empty (Performance extras Setup row accepted by ruling; integration-s2 lines also present on its own checkout, including one "10188 kWh Why this figure" line that differs between the two heads); values report guard not isolated by a URL test (redundant behind the shell route guard).

# Closer report: claude/b2-performance-talent (1 Dec 2026)

Code head at the time of this report: `c694880` (this report is committed after it).
Merged: `origin/claude/integration-s2` (merge `0300974`, both sides kept).

## Features and switches

All four are behind the performance-extras switch row (`#/perf-extras`), OFF by default. Only HR and the General manager may change a switch. Each switch can be taken back by undo, but only for the latest change to that feature.

| Feature | Switch | Default | Routes |
| --- | --- | --- | --- |
| Improvement plans | `pip` | off | `#/perf-pip`, `#/perf-pip/<id>` |
| Continuous feedback | `feedback` | off | `#/perf-feedback` and give, ask, reply, report, concerns |
| Competency framework | `competency` | off | `#/perf-competency` and gaps, new, assess, `<id>` |
| Core values | `values` | off | `#/perf-values`, `/manage`, `/report` |

Built (from earlier commits on this branch): plans with goals, reviews, outcome, two-step sign-off (manager step, then HR step; the HR person who opened a plan cannot sign it), history, PDF; feedback feed, give, ask, reply, report, HR concerns page; competency editor, levels, expected rules, self and manager assessment, gaps; values list, manage, report.

Not built, from the earlier notes: plan edit and withdraw, reminders, a follow-on for "extended" outcomes, and the dead branches noted there.

## Gates (exact runs on the code head)

| Gate | Result |
| --- | --- |
| `pnpm -r typecheck` | exit 0 |
| `pnpm lines` (max 80) | exit 0 |
| Engine unit suite | exit 0: 119 files, 1720 tests passed |
| Web unit suite (full, `npx vitest run tests/unit`) | 1 failed, 7634 passed, 1 skipped (7636). The failure: `ui-conformance.test.ts` "no screen breaks a rule its baseline entry does not allow": `#/books/recurring: empty`. Caused by integration-s2 removing its allow entry (blank-allow). Re-run on the regenerated file: same single failure. |
| perf shard (desktop and phone, all specs incl. concern, PIP sign-off, competency self-assessment, Arabic) | exit 0: 70 passed, 0 failed (35 per project). The brief's "62 of 62" was the earlier count; the shard now holds 70 tests. |
| leak-bank-hidden | exit 0: 18 passed (run on the head before the last two spec-only commits; the scan code did not change since) |
| blank-bank | exit 0: 77 passed |
| blank-ratchet | exit 1, timed out at 40 min. 243 passed, 8 failed, all integration-s2 blank pages: finance_officer, accountant, office_admin, compliance_officer, fleet_manager, recruiter, branch_manager, auditor_readonly (review360 requests, books recurring) |
| golden hr and gm | exit 1. See golden below. |
| golden on integration-s2 checkout (control) | exit 1, same forecast, projects, recurring-journal and review360 differences |

## Concern test, sign-off, self-assessment

- Concern test (`perf-feedback.spec.ts`): passes desktop and phone. The earlier failure was a type error in the spec (fixed with an optional chain). The assertion is unchanged.
- PIP sign-off chain (`perf-pip-signoff.spec.ts`): passes desktop and phone. HR who opened the plan cannot sign the HR step; the line manager signs first; then the General manager.
- Competency self-assessment (`perf-competency.spec.ts`): passes desktop and phone.

## Guard-removal proofs (item 5)

- CompetencyView (`competency/View.tsx` seat check): removing it fails "IT is refused the competency pages" (from the mutation sub-agent, commit `209dc8d`, on the scratch branch).
- ValuesView manage guard: removing it FAILS "a manager, an employee and IT are refused the manage page". Proven.
- ValuesView report guard: removing it does NOT fail any URL test. Employee and IT are refused earlier by the shell route guard, so the component guard is a second line, not isolated by a URL test. Not proven.
- Give reply guard (`feedback/Give.tsx`): no test failed before; added "a seat the request was not asked of gets no reply form" (commit `daf0398`, on this branch). Removing the guard now fails it. Proven.
- Ask (`feedback/Ask.tsx`): no guard of its own. Its refusal comes from the feedback view and the shell route guard. Nothing to remove.

## Money and leak routes

- Leak routes: `e2e/leak-routes.s/perf.json` holds the performance routes for 18 seats. The leak scan (`leak-scan.spec.ts`) turns on the four switches as HR (`switchOnFeatures`) before walking them. The default and tenant lists (`leak-routes.d`, `leak-routes.t`) are unchanged.
- No money on the four features.

## Arabic and phone width (item 6)

- `perf-arabic.spec.ts` checks, with all four switches on, each performance page in Arabic at the current width: no sideways scroll, and no text box past the window edge.
- The check exempts only a horizontal scroller marked as a scroller: role `tablist`, `data-scroll="tabs"` (the shell's group tabs, `src/shell/GroupTabs.tsx`), or a focusable `role="region"` with `tabindex="0"` (the talent tables). `overflow: hidden` is never exempt.
- A self-test clips Arabic text inside an `overflow: hidden` parent and expects the check to flag it. It passes.
- Passes desktop and phone on the final perf run.

## Golden (hr and gm)

The golden files are unchanged. The walk text differs from them:

- Accepted by the ruling: the "Performance extras" Setup row and its switch screen lines.
- Not from this branch: forecast and projects "not on" pages, recurring-journal lines, review360 requests empty line, and `10188 Why this figure` / `10188 kWh Why this figure`. The integration-s2 checkout shows the same differences. The `10188 kWh` line differs between the two heads and needs a look by the integration owner.

## Open items

1. Web unit suite: one ui-conformance failure (`#/books/recurring`, empty). Integration-s2's allow-list change. The baseline and the blank allow-list belong to the integration owner. I did not edit them.
2. Blank-ratchet: 8 integration blank pages and a 40-minute timeout. Needs the integration owner and a longer shard limit.
3. Golden hr and gm: not empty. Accepted perf Setup lines; the rest is integration's.
4. Values report guard: not isolated by a URL test (shell guard refuses first). Either a component-level test or remove the redundant guard, the controller's call.
5. Ui conformance file: regenerated on the merged head (591 rows, `c694880`). Pending the integration owner's decision on `#/books/recurring`.
6. Talentx undo: left alone, per the ruling.
7. Ask component: no guard of its own; its refusal depends on the feedback view and shell guard.
8. The closer report from another session (`dd07303`) was replaced by this file.
