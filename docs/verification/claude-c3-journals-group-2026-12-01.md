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

## Round 1 of the controller's review (applied)

1. Reversal waits for the run's own journal. A run's journal is found by its
   ledger number (recorded on the run as `ledgerSeq`). Waiting: refused with
   "The run still waits for sign-off. Withdraw or decline it instead."
   Declined: refused with "That run was declined, so there is nothing to
   reverse." Signed: allowed. The Reverse button shows only when allowed.
   Note: there is no withdraw action in the ledger; the sentence is the
   controller's wording and should be changed if withdraw does not exist.
2. The seed is read only for the Zarqan default tenant (`?tenant=` absent or
   `zarqan`). Other companies (`najma`, `mirsal`, `elnilein`) read none of it.
   Open question: with Group view on, the seed still shows. It is the bank's
   own template list and is not entity-specific. Say if it should hide too.
3. Seed events carry seq 0 and are never written into the log. The log numbers
   from 1 (`BOOKS_INITIAL`). Tests: a template saved after the seed is seq 1,
   a save under a seeded id replaces the seed once, and the audit line names
   only the real template.
4. Tests: every seed account (6130, 1215, 6310, 2020) exists in the chart, and
   each template passes `recurProblem` and `checkBalanced`.
5. Removed the stale `#/books/recurring` entry from `e2e/blank-allow.ts`.
6. Entity-limited seat (item 8), see below.

## Entity-limited seat (group view), round 1 item 8

- A seat can be limited to one entity. Limitable seats are the finance officer
  and the accountant (`SCOPED_SEATS`). HR and the General manager set the limit
  in Setup, behind Group view, and never have one.
- Enforced in the reducer (refusal returns the state unchanged): switching to
  another entity or to All entities; profile saves, group pay posts and pay
  changes for another entity; recharges that do not touch the seat's entity.
- Read side: `accessOf` gives `scope` and never `consolidated`; `activeOf` and
  `choicesFor` return only the seat's entity.
- Audit line for each limit set or lifted (no amount).
- Tests: `tests/unit/entities-scope.test.ts` (refusals asserted by identity).
- Round 2: closed the gaps the survey found. Messages: the group directory,
  the cross-entity chat, its tags and the route to a group person all refuse
  another entity's person (`mayReachGroupPerson`). The entity ledger
  (`#/entities/ledger/<id>`) refuses another entity's id (`entityGate`) and
  hides the picker. Search, the reports builder, insights and the exports
  were surveyed: none carries group data, so no filter was added there.
- Seed with Group view on: shows under the main entity and All entities only
  (`seedShownFor`); hidden under any other entity; shown as always with
  Group view off.
- E2e: `e2e/books-reversal.spec.ts` (desktop and phone, both pass against a
  preview built from this checkout on port 4411).

## Not built (the brief's remaining items)

- Recurring journals: the "skipped" list is only the refusal notes shown
  after a run. A persisted skip record was not built.
- No e2e spec was added or run for the reversal and seed. Unit tests only.
- Locked-period refusal of a reversal: covered by unit tests only, not e2e.
