# c3-journals-group: verification, 1 Dec 2026

Branch: `claude/c3-journals-group`. Brief: BUILD-LEDGER rows "Recurring
journals" and "Group view across entities".

## What was found already in the checkout

Recurring journals (`packages/engine/src/books/recurring.ts`,
`apps/web/src/books/recurring/`): templates with lines, monthly, quarterly
and yearly schedules, start and end months, day rules (last day or a day
clamped to the month), pause, resume and end, a "Run due journals" action
that prepares each due period once as a manual journal for sign-off through
the ledger's own journal engine (`j-prepare`, `j-decide`), the period lock
(closed and soft-closed months refused, nothing created), and an audit line
per step with no amount. Unit tests existed for all of these.

Group view (`apps/web/src/entities/`, `apps/web/src/demo/data/entities-group.ts`):
the Setup switch (off by default), an entity switcher, "All entities",
per-entity profile, rates, pay, ledger, staff moves, intercompany recharges
as balanced pairs, and the fictional Zarqan group entities, which exist only
behind the switch (navigation and group routes are hidden and guarded while
it is off). Seat checks sit in `access.ts` and `state.ts`. Unit and e2e
specs already existed.

No older `claude/build-entities` or `claude/build-finance-a` code was ported:
the current checkout already contains the equivalent code, and merging an
old branch blindly was ruled out by the brief.

## What was built in this session

Recurring journals:

- Reversal of a run. A run can be reversed once. The reversal is a manual
  journal with every line swapped, dated on the day it is reversed, and it
  waits for a second person to sign it off, like any run. Engine helper
  `reversalDraft` and key `recurReverseKey` (packages/engine).
- Rules: `recurring-reverse` event; codes `rec-not-run` and
  `rec-already-reversed` (plus the existing `rec-bad-key`), each in English
  and Arabic.
- Runs list on each template card: every run as "prepared for sign-off" or
  "reversed", with a Reverse button only where the books rule and the
  ledger's own check both allow it.
- Seed: two fictional templates open the page filled, both starting in
  January 2027 (`apps/web/src/books/recurring/seed.ts`). None is due, none has
  run, and no journal waits for sign-off, so no figure, task or decision in
  the default story moves. The seed is read beside the books log, not put in
  it: the log stays plain data (the amounts are integer fils, which a JSON
  round trip cannot hold), and the books-close count is unchanged.

## Tests

- `packages/engine/tests/books-recurring.test.ts`: reversal swaps lines,
  balances, dates the reversal, has its own key.
- `apps/web/tests/unit/books-recurring.test.ts`: reverse once (second try
  refused), not-run refusal, soft-closed-month refusal with nothing created,
  reversal audit line with no amount. Two existing tests now look a template
  up by id rather than by position, because the seeded templates come first in
  the list. Existing tests cover schedules (dates,
  clamping, catch-up, end month), once-only runs, the closed-month refusal and
  sign-off by a second person.

## Not built (the brief's remaining items)

- Group view: an entity-limited seat (a seat that sees one entity only) does
  not exist in the seat model. Building it needs a new scope in the seat
  grants, guards on every group screen, and security checks. It was not
  started.
- Recurring journals: the "skipped" list is only the refusal notes shown
  after a run. A persisted skip record was not built.
- No e2e spec was added or run for the reversal and seed. Unit tests only.
