# QA walk: insights and reports (30 Nov 2026)

Branch `qa-crm-insights` (from `qa-crm`, wave 8). Zarqan Demo Bank, as HR, GM,
manager, employee and IT; 1440 x 900 and 390 x 844. A scratch copy with
`claude/build-insights-deep` merged was used to read the filled Insights.

## Insights seed (owned by claude/build-insights-deep)

Not duplicated. That branch (`991165c3`) already fills Insights: Demo
connections on (website, Instagram, LinkedIn, Facebook, X), weekly
schedules, three saved views, two alert rules, sample dates before the demo
day. Gap left there (its own note): seeded rule and view names are English
only. All 13 `#/insights/*` routes walked on the merged copy: no console
error, no page error, no failed request, no horizontal scroll, no money.

## Findings

| route | role | viewport | what | status |
| --- | --- | --- | --- | --- |
| #/budgets/actual | HR, GM | both | Every cost centre read "100.0% Favourable" with actual AED 0.00 (G5); headline was a large favourable sum | fixed: reading "No actuals yet", percent blank, headline words "No actuals yet" while nothing is posted |
| #/budgets/plan | HR | 390 | Page 503 px wide (filter chips in one row, grid track grew): horizontal scroll | fixed: chips wrap, grid column `minmax(0, 1fr)` |
| #/reports (catalogue, Ask) | HR, GM | both | Words "approvals wait", "approval steps" | fixed: "sign-offs" |
| #/reports (catalogue) | HR, GM | both | Titles "Approval speed", "Approval routing" (nav/areas/intel.ts, i18n swIntelGov) | not fixed: Intelligence desk labels (agent 4) |
| #/pay-run/recon | HR | both | Payroll expected 1,100,558.21 and Unexplained difference 68,440.00 do not tie to net pay (G4) | not fixed: finance/recon, seeded statement; belongs elsewhere |
| #/assist/ask | HR, IT, manager, employee | both | Rules used drawer: opens, closes with Escape, path/guards shown, IT gets no pay, Arabic question matched | no fault found |
| reports, budgets | HR, GM, IT | 1440 | Hide amounts on: no AED figure on 24 report and budget pages; IT sees none | no fault found |

## Not seen / limits

The machine was at load 25 shared by 7 agents, so the click-every-button walk
was cut short; builder, ask, templates, dashboards and budgets pages were
opened and key actions (add filter, save as view, ask, rules used) pressed.
Golden text for `#/budgets/actual` and the catalogue lines changes by design:
the controller must regenerate the golden for those two routes (headline
figures unchanged).
