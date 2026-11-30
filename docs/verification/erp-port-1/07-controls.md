# Item 7: segregation of duties and access review

Engine area: `controls` (`packages/engine/src/controls/`). The controller
adds the subpath export `@payroll/engine/controls` (it already resolves in
the web tests).

## Ported

| Source (import/erp) | MubinFlow |
| --- | --- |
| `server/admin/sod/matrix.ts` | `controls/sod.ts`, `controls/findings.ts` |
| `server/admin/access-review/review-rules.ts` | `controls/review.ts` |
| the wording | `controls/messages.ts` (`EN`, `AR` re-exported from `messages-ar.ts`) |
| the constants | `rules/controls-pack.ts` |

Changes from the source: dates are ISO strings (no clock inside the
engine, no fixed time zone); refusals are stable codes plus params
(`SOD_BLOCKED`, `SOD_REASON_NEEDED`, `AUDITOR_END_NOT_FUTURE`,
`AUDITOR_TOO_LONG`) with wording in `messages.ts`; the matrix is read
from a rule pack and its duty ids are MubinFlow permission ids
(`pay.prepare`, `pay.approve`, `people.salary-view`, `access.manage`,
`pay.export-sif`); a rule may list exempt role ids (the General manager
for two of the four pairs, matching the existing Separation screen).
New: `accountsDue` (never signed in, stale, not reviewed this period),
`sodFindings`, `summariseOutcomes`, `reviewComplete`.

## Skipped

- Customisation field modes (`customization/field-modes.ts`): not among the
  files in import/erp (there is no `customization` folder), so nothing to
  port. The inventory lists it as A1 only.
- The ERP had no tests for either file; new ones were written.

## Rule pack

`controls-defaults` (version 2026-11-30), every value status `convention`,
source `ENGINE_CONVENTION`: SoD rule ids, the four pairs with action
WARN/BLOCK and exempt roles, `sodMinReasonLength` 10, `reviewDays` 21,
`reviewEveryMonths` 3, `staleSignInDays` 90, `reminderEveryDays` 7,
`maxAuditorDays` 180, `readOnlyPermissions`. None is law; a company may
change them.

## Adapter and screen

- `apps/web/src/setup/access/controls.ts`: `buildControls(d, company,
  keptIds, today)` turns the existing `AccessData` (users, permissions,
  last review) into conflict and due-account lists. Read only.
- `apps/web/src/setup/access/ControlsPanel.tsx`: a panel listing both,
  mounted under "Duties kept apart" (one line in `SetupAccess.tsx`).
  Strings in `i18n/en/controls.ts` and `i18n/ar/controls.ts`; the
  namespace is registered in both `i18n/*/index.ts` (one import, one key).
- Audit: recording a review already writes a line (`access-signoff` and
  `access-unsign` are in `LEGACY_AUDITED`); the panel itself records
  nothing, so no new audit action.

## Tests

Engine: `tests/controls-sod.test.ts`, `tests/controls-review.test.ts`
(29 tests, passing). Web: `tests/unit/setup-controls.test.ts` (5, passing).
Result today: no SoD conflict among the demo users; all 12 users are due
for the Q4 review until kept.

## Register

No new module id, nav area, state slice or audit action type. i18n
namespace `controls` added to both catalogues. No libraries added.
