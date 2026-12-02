STATUS: DONE

Dead-click fixer D1. Page section: `assist`. Branch `claude/deadfix-d1`,
base `origin/claude/design-joined-c` (ddb57da3).

## Dead boxes fixed (page `#/assist/rules`)

All eleven dead boxes are rule rows (`<li>`) in the rule list. Each is a
rule the viewing seat may not ask ("Not for your role"). Each row
contains no link, but its sibling rows are links, so the walk read it as
a row of links with nothing to press.

| page | box | which | why | what it opens now |
|---|---|---|---|---|
| #/assist/rules | rule row `team.on-leave` | 3 | Reference text only: the seat may not ask this rule, so there is no Assistant question to open. | Nothing (marked `data-static`) |
| #/assist/rules | rule row `team.waiting-for-me` | 3 | As above | Nothing (marked `data-static`) |
| #/assist/rules | rule row `team.papers-expiring` | 3 | As above | Nothing (marked `data-static`) |
| #/assist/rules | rule row `own.expense-claims` | 3 | As above | Nothing (marked `data-static`) |
| #/assist/rules | rule row `own.payslip-months` | 3 | As above | Nothing (marked `data-static`) |
| #/assist/rules | rule row `own.payslip-net` | 3 | As above | Nothing (marked `data-static`) |
| #/assist/rules | rule row `company.on-leave` | 3 | As above | Nothing (marked `data-static`) |
| #/assist/rules | rule row `company.headcount` | 3 | As above | Nothing (marked `data-static`) |
| #/assist/rules | rule row `company.papers-expiring` | 3 | As above | Nothing (marked `data-static`) |
| #/assist/rules | rule row `company.net-pay` | 3 | As above | Nothing (marked `data-static`) |
| #/assist/rules | rule row `finder.report` | 3 | As above | Nothing (marked `data-static`) |

Not chosen: option 1 (open a page). A rule the seat may not ask has no
Assistant question the seat may open, so there is no legal destination.
Option 2 does not apply, since the row holds no controls.

Rows the seat may ask (`mine` true) are unchanged. They keep their link
examples, and the walk already accepts them.

## Code change

- `apps/web/src/assist/Rules.tsx`: the `<li>` of each rule gets
  `data-static` when `mine` is false. The comment above it is updated
  to say why. No figure, guard, refusal or wording changed. No test,
  spec or shared file changed.

## Checks (real exit codes)

| check | command | exit |
|---|---|---|
| 1. typecheck | `pnpm -r typecheck` | 0 |
| 2. lines | `pnpm lines` ("line length ok (max 80)") | 0 |
| 3. unit tests (assist folder) | `pnpm vitest run` on `assist-rules`, `assist-ai-ui`, `assist-receipt`, `assist-draft`, `assist-ai-model` | 0 (5 files, 86 tests passed) |
| 4a. walk hr | `-g 'hr: nothing ... [assets+assist+attpay+bankchan]'` | 0 (4 of 4 passed) |
| 4b. walk gm | `-g 'gm: nothing ... [assets+assist+attpay+bankchan]'` | 0 (4 of 4 passed) |
| 4c. walk manager | `-g 'manager: nothing ... [absence+airticket+assist]'` | 1 (4 failed; see below: the assist rows are clear; the failures are `#/airticket/my` only) |
| 4d. walk employee | `-g 'employee: nothing ... [absence+airticket+assist+billing+calsync+compoff]'` | 1 (4 failed; see below: the assist rows are clear; the failures are `#/airticket/my` only) |
| 4e. walk it | `-g 'it: nothing ... [assist+config-versions+devices+directory-sync+doc+docread]'` | 0 (4 of 4 passed) |

Walk command: `E2E_BASE_URL=http://localhost:4431 pnpm exec playwright
test --trace off --project=desktop --workers=1 e2e/no-dead-clicks.spec.ts -g "<title>"`,
on the preview server from `node scripts/e2e-shard.mjs serve` on port
4431 (E2E_PORT). Server stopped after the walk (`stop` exit 0).

## Remaining failures (not on my pages)

The manager and employee walks still fail, but only on `#/airticket/my`,
which is outside the assist section. The walk reports two tiles there:
"Booked AED 0.00" and "Held by open claims AED 0.00". Owner: the airticket
fixer. Nothing in the assist section remains in either log.

Note for the controller: the `[assist...]` titles in the reports also
include other pages (`assets`, `attpay`, `bankchan`, `config-versions`,
`devices`, `directory-sync`, `doc`, `docread`, `absence`, `billing`,
`calsync`, `compoff`). Those pages belong to other fixers. I did not walk
or change them.
