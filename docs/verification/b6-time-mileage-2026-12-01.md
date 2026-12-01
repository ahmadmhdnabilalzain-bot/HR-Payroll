# B6-4 Mileage claims from distance: built note (2026-12-01)

Branch `claude/b6-time`. Demo state only; nothing is sent anywhere.

## What it does

- Setup page `#/mileage/setup` (HR and General manager): switch
  "Mileage claims from distance" (OFF until saved) and the rate per
  kilometre in AED, kept as whole fils. Each save is a new version and
  writes an audit line. With no rate the figure is 0 and the page warns.
- My expenses: while the switch is on, a "Mileage claim" button opens a
  sheet with From place and To place (12 fictional UAE places), a
  read-only distance from the "Demo distance connector", "Why this
  figure" (places, connector, km, rate, total), "Adjust distance (km)"
  and "Reason for the change". A changed distance needs a reason; the
  claim then carries "Distance changed by claimant" and the route text
  says the flag is shown to each person who signs off.
- Off: nothing new appears on any existing page.

## Where

- `packages/engine/src/mileage/` (connector, priceMileage, adjustDistance);
  exported from `src/index.ts`. Test: `packages/engine/tests/mileage.test.ts`.
- `apps/web/src/mileage/` (module, state, audit, areas, Setup, claim sheet).
  The place table is the engine's, so ids match by construction.
- `apps/web/src/home/extra/MyExpenses.tsx`: one import and the button.
- `packages/contract/src/expenses.ts`: flag code `distance-adjusted`.
- Words: `src/i18n/en/mileage.ts`, `src/i18n/ar/mileage.ts` (Arabic needs
  native review). Tests: `tests/unit/mileage.test.ts`; e2e written, not run:
  `e2e/mileage.spec.ts`.

## Limits

- The distance is great circle times a 1.2 road factor, whole km. It is a
  demo table of invented places, not a map service.
- The flag is carried in the claim's note text and in the mileage slice
  (`mileageLines`); the shared claim type (`ClaimFields`) has no flag field
  and was not changed.
- The API already prices per km; the web does not call it yet.
