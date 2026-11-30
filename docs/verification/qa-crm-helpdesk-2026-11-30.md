# QA helpdesk walk, 30 Nov 2026

Tested on scratch/helpdesk-test (wave 8 + origin/claude/build-helpdesk), port 4402.
Roles: HR, GM, manager, employee, IT. Viewports 1440x900 and 390x844.

| route | role | viewport | what | fixed / not |
|---|---|---|---|---|
| #/helpdesk/my | employee (Jose) | both | My requests empty (no seeded staff request) | fixed in helpdesk patch (seed ticket HD-0018, scratch commit 8861f812; tests updated 17 to 18, 6 to 7) |
| #/helpdesk/my | HR, IT, manager | both | My requests empty for agents | not fixed: natural for agents, only the employee persona is demoed |
| #/helpdesk/setup | HR, GM | phone | checkbox inputs 20x20 | not a bug: the wrapping label is 44px high |
| all 19 routes | all | both | console errors, page errors, failed requests, horizontal scroll, blank pages, banned wording, raw keys | none found |

Counts: found 1 real (plus 2 checked and dismissed), fixed 1, not fixed 0, belongs elsewhere 0.

Walked: 19 routes (overview, tickets, ticket pages, queue filter, intake, articles, article new, visits, reports and 5 report pages, setup, my, my/new) x 5 roles x 2 viewports; every button and tab on each page pressed (first 30 per page). Employee and IT see the "not open to this seat" page on agent routes. The service desk shows no money, so Hide amounts and IT-no-pay do not apply. Ticket actions (note, escalate, task, visit, article form) exercised with no errors.

Patch: docs/verification/qa-crm-helpdesk-fixes.patch (helpdesk code, not pushed; apply with git apply on the helpdesk branch). Head commit in hd-fix: see git log.
