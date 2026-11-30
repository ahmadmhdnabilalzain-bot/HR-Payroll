# Task 20: calendar sync (LEA-021), workstream `calsync`

Two-way calendar sync as a connector, with a labelled Demo calendar only.
No live call is made and no real integration is claimed. Live by default (LEDGER 24dm): the setting is on, nothing is connected
until HR connects the Demo calendar; no existing figure changes.

## What was built

- Engine, `packages/engine/src/calsync/plan.ts` (pure, ISO day strings,
  no clock): `calsyncPlan(leave, remote, mapping, direction)`,
  `calsyncApply`, `calsyncRemoteUid`. Leave becomes outbound create,
  update or delete by stable uid (`<leave id>@calsync`); a remote event
  that is not ours becomes an inbound busy block. Rules: leave wins over
  a remote edit of a leave-owned event (it is set back); a remote
  deletion is flagged and not applied; a cancelled leave removes what we
  wrote; running twice changes nothing. Outbound carries only the fixed
  title "Out of office": there is no leave type or reason in its types.
- API, `packages/api/src/calendar-sync/`: typed `CalendarConnector`
  (id, label, status, list busy events in range, create, update, remove
  by stable uid), `demoCalendarConnector` (in memory, label
  "Demo calendar"), Google and Outlook registered as "Not connected:
  needs the client's own app registration", every call refusing. No
  network code (a test reads the source for it).
- Web, `apps/web/src/calsync/`: slice `calsync` (versioned settings,
  connections per person or company, the Demo calendar's events, the
  mapping, imported busy blocks, the sync log), the Setup page
  (`#/calsync`: switch on, direction out/in/both, the privacy statement,
  connector cards, connect per person or company, Sync now, a "try a
  change" box that edits or removes a Demo calendar entry, the sync log
  with a Why drawer on every line), and My calendar (`#/calsync/mine`).
  Words in `words.ts`, English and Arabic (NEEDS NATIVE REVIEW).
- Privacy rule, stated on the page: only "Out of office" busy time is
  shared; the leave type and the reason are never sent, and the title
  and details of a remote event are never read.

## Decisions

- Only booked leave is shared; waiting, declined and withdrawn are not.
- The web Demo calendar is mirrored in the slice (the browser cannot
  import the API package); the API connector is the typed contract.
- The Demo calendar is seeded with two fictional busy days per person
  when it is connected (3 and 10 days after the demo's today).
- "Explain" is the Why drawer (ui/Drawer) because the figures are
  counts, not money; the page holds no amount, so no Money masking
  applies. IT cannot open Setup; IT has no My calendar area.
- A flagged remote deletion stays flagged on each run until HR acts;
  there is no "write it again" action yet.

## Routes and areas

`#/calsync` (Setup, HR and General manager, `noIt`), `#/calsync/mine`
(My calendar, employee, manager, HR, GM: each their own). If HR switches it off, My
calendar shows "Calendar sync is off"; Setup always opens.

## Tests

- `packages/engine/tests/calsync-plan.test.ts` (9)
- `packages/api/tests/calendar-sync-connector.test.ts` (3)
- `apps/web/tests/unit/calsync-state.test.ts`: default live and no figure changed, versions,
  connect/disconnect, sync, idempotence, leave wins, deletion flagged,
  no leave type in state, audit lines, Arabic parity, areas.
- `apps/web/e2e/calsync.spec.ts` written, not run (desktop and phone).

## REGISTRATION BLOCK

- module id: `calsync`
- slice id: `calsync`; state key: `calsync` (object: versions,
  connections, remote, mapping, blocks, log)
- reducer action types: `cal-settings`, `cal-connect`, `cal-disconnect`,
  `cal-sync`, `cal-demo-change`
- section ids: `calsync`
- itemKinds: none
- fixKinds: none
- area ids: `setup.calsync`, `me.calsync`
- note ids: none
- task ids: none
- module-level `let` files: none
- audit action codes: `setup.calsync-settings`, `setup.calsync-connect`,
  `setup.calsync-disconnect`, `setup.calsync-run`, `setup.calsync-demo`
- e2e spec file: `apps/web/e2e/calsync.spec.ts`
- MASTER-FEATURES rows covered: LEA-021 (two-way calendar sync; Demo
  calendar connector only, Google and Outlook not connected)

## What remains

Real Google and Outlook adapters need the client's own app registration
and a network port; a "write it again" action for a flagged deletion;
native review of the Arabic.

## Registrations to remove

Nothing outside my folders was edited. The controller's registrations to
undo if this module is dropped: module `calsync` in the kernel registry
ADDED list; `tests/unit/kernel-registry.test.ts` and module-state
entries (none needed: no module-level `let`); section `calsync` and
areas `setup.calsync`, `me.calsync` (arrive from areas.ts); the e2e
shard entry for `calsync.spec.ts` in `scripts/e2e-shards.mjs`; any
blank-allow or leak-route entry for `#/calsync` and `#/calsync/mine`.
No i18n catalogue entry: words live in `src/calsync/words.ts`.
