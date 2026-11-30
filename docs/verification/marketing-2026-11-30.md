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

## Merge and demo content (owner order, 30 Nov 2026)
- origin/claude/integration-wave8 merged into this branch. Registrations
  follow the per-module pattern: `kernel.expect.ts`, `state.reviewed.ts`,
  `e2e/shards.d/marketing.json`, `scripts/removal/marketing.json`, a row in
  `docs/specs/module-inventory-map.md`.
- The default demo opens filled: 6 campaigns (sent, scheduled, waiting
  for sign-off, draft, two social posts), CRM-based audiences, two capture
  forms with 6 captures and attribution, a funnel (13,607 reached, 242
  clicked, 10 captured, 6 in CRM, 2 qualified, 1 converted), events with
  registrations, a 14-line content calendar from 2 Oct to 26 Nov, all three
  performance categories connected as labelled demo adapters. Dates run up to
  the demo day (27 Oct 2026) and ahead. Marketing pages use the shared page
  head and empty state (UI conformance clean for Marketing).

## Tests (30 Nov 2026, after the merge)
- Marketing unit tests: 22 files, 222 tests, all passing.
- Whole unit suite on the merged tree: 6699 passed, 5 failed, none a
  Marketing test: `crm-removal` (names `packages/api/tests/
  wfh-settings.test.ts`), `i18n` ar-files-flagged (`src/i18n/ar/index.ts`)
  and three `ui-conformance` checks on other screens. Not checked against
  the base branch alone. The suite was not re-run in full after the last two
  small edits (shared head, empty-state wording); Marketing, registry,
  conformance and style tests were.
- e2e `marketing.spec.ts` (own shard `marketing`): 8 of 8, desktop and
  phone, before the merge and the demo fill; re-run once after the fill.
- `pnpm lines` and `pnpm typecheck`: clean.
- NOT passing / NOT run: `golden-text` (hr and gm) differs by lines from
  other areas only (none is Marketing wording or a headline figure);
  blank-pages and no-dead-clicks walks were stopped at their time limit.
- Two independent reviews (foundation, screens) found real issues; all
  fixed except: the audience is read live at send time, repeat captures are
  not deduplicated in CRM, and some success messages do not read back the
  reducer result. No advisor tool was available.
