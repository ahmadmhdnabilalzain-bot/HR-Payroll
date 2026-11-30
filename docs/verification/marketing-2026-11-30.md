# Marketing (gap 2): verification, 30 Nov 2026

Branch `claude/build-marketing`. Module `apps/web/src/marketing`, wiring
`apps/web/src/wiring/marketing-crm.adapter.ts`. Spec: LEDGER 24ea and 24ec.

## What was built (routes under `#/marketing`)
| Route | Content |
|---|---|
| (none) | Overview: sign-off queue, funnel, cost per lead, spend, events |
| campaigns, campaigns/new, campaigns/<id> | write, sign off, schedule, run (demo), results, spend |
| templates | wording per channel with placeholders |
| audiences | segments (CRM or own list), own people, consent register |
| forms, forms/<id> | capture forms, test capture "as a visitor" |
| links | UTM builder and tracked links (clicks simulated) |
| leads | attribution, funnel, cost per lead, captures |
| events, events/<id> | events and webinars, registration, waiting list |
| calendar | month grid and list of campaigns, events, content |
| performance (+ social, search, ai, adapter pages) | demo dashboards |

## Rules held
- One-way dependency: Marketing never imports crm, sales or insights; CRM
  is reached through `ports.ts`; removal test and boundary test.
- Consent: a send reaches only people with consent recorded and no later
  opt-out; a form cannot undo an opt-out; wording is "consent recorded".
- Demo adapters only: nothing is sent or fetched, no credential field.
- Spend is typed in; no journal, no pay; headline figures unchanged
  (seed test compares every non-marketing slice).
- Sign off / decline wording only; Arabic parity enforced by types and a
  words test; no prices, dates promised or compliance claims.

## Decisions taken (no controller available)
- Group "Marketing" in the Pay section beside Sales; two new grants.
- No Home tiles, inbox notes or tasks, so "Waiting for a decision" stays 4.
- A lead is made for every capture, consent or not; consent only governs
  later messages.
- The stop line is appended to simulated messages, not required in text.
- Arabic for consent is "إذن" because the glossary forbids "موافقة".

## Open items
- Real adapters (mail, messaging, social, analytics) are later work behind
  the same ports; none is implemented.
- Native Arabic review of all new strings.
- Audience is read live at send time (not snapshotted at sign-off).
- Dedupe of repeat captures by e-mail in CRM.

## Tests (30 Nov 2026)
- Marketing unit tests: 21 files, 221 tests, all passing.
- Whole unit suite before the last review fixes: 6490 passed, 4 failed
  (`crm-removal` names `packages/api/tests/wfh-settings.test.ts`, and three
  `ui-conformance` checks on `payrun/RunBar.tsx` and a stale baseline; none
  is a Marketing file; not checked against the base branch). Marketing
  tests were re-run after the fixes.
- e2e `marketing.spec.ts` (own shard `marketing`): 8 of 8 on desktop and
  phone.
- `pnpm lines` and `pnpm typecheck`: clean.
- NOT passing / NOT run: `golden-text` (hr and gm) shows added lines from
  other areas only (Insights saved views, Focus, Undo history, a payslip
  check), none Marketing wording and no headline figure; blank-pages and
  no-dead-clicks walks were started and stopped at their time limit, so
  they are unverified. Leak-route lists were regenerated.
- Two independent reviews (foundation, screens) found real issues; all
  fixed except: the audience is read live at send time, dedupe of repeat
  captures, and success toasts that do not read back the reducer result.
