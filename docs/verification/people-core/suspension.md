# Suspension (PEO-025), 30 Nov 2026

Folder `apps/web/src/suspension`, module id `suspension`, section
`suspension`, item kind `suspension`, action prefix `susp-`.

## What was built
- Suspension as a lifecycle state: HR opens one (reason category, first
  day, review date, note); the General manager signs off, declines, or
  takes a signed one back; HR lifts it (date, outcome) or moves the
  review date. On the review date a task reminds HR.
- A person shows as Suspended (from the first day) on their own page
  `#/suspension/person/<id>` and in the list `#/suspension`.
- Pay effect by the client's policy (`#/suspension/settings`, versioned,
  default "no change"): full pay, half pay, unpaid, hold pay for review.
  The case page computes it for a month from the person's monthly gross
  (latest payslip in the demo data): days suspended, day's rate, figure,
  each with an explain drawer (days, rate basis, policy version). It is
  exported (CSV or Excel, masked when amounts are hidden). It is NOT
  applied to the pay run. Port for the pay run:
  `suspensionPayEffect(state, employeeId, month, gross)` in `effect.ts`
  (the gross is the 4th argument because the slice does not hold pay).
- Seats: IT sees no suspension and no pay; the General manager decides;
  HR acts; the person and a line manager read only their own status
  (no note, no pay). Declined cases are never shown to the person.
- Audit line per action (reference only, never name, note, outcome,
  date or amount). Bilingual strings in `text.ts` (English and Arabic
  with identical placeholders).

## Routes
`#/suspension`, `/new`, `/settings`, `/person/<id>`, `/<case id>`;
`#/item/suspension/<id>`.

## Reducer actions
susp-open, susp-signoff, susp-decline, susp-takeback, susp-lift,
susp-review, susp-policy. Fix kind: `suspension` ({ id }).
Areas: people.suspension, setup.suspension, me.suspension.
Setting: the policy lives in state (`suspPolicy`: mode, divisor,
version), not in a tenant setting.

## Tests
`tests/unit/suspension.test.ts`, `tests/unit/suspension-render.test.tsx`,
`e2e/suspension.spec.ts` (the module is on by default; no `?on=`).

## Where the warnings screen says suspension is not built
`apps/web/src/i18n/en/warnings.ts` line 172 (`notBuilt`, with the Arabic
twin in `i18n/ar/warnings.ts`), and the comment at
`apps/web/src/warnings/state.ts` line 13. Not edited.

## Registrations to remove
Everything is inside `apps/web/src/suspension`, plus these outside it
(the controller adds them; delete them to remove the module):
- `tests/unit/kernel-registry.test.ts`: module id `suspension`, section
  `suspension`, item kind `suspension`, area ids `people.suspension`,
  `setup.suspension`, `me.suspension`, action types (the seven above),
  state keys `suspCases`, `suspPolicy`, `suspSeq`.
- `tests/unit/module-state.test.ts`: nothing needed (no module-level
  state; the slice lives in the store).
- `scripts/e2e-shards.mjs`: `e2e/suspension.spec.ts`.
Owned files outside the folder: `tests/unit/suspension*.test.ts*`,
`e2e/suspension.spec.ts`, this note.

## Remains
Not run: e2e, a build. Pay run does not read the port yet. A person's
profile page elsewhere does not link to the history (the page is its
own).
