# ERP port 1, item 8: loans, fines, journal tests, seal, DNS guard

Five small ports. Each is its own unit, so the controller can commit them
one by one. Money is bigint fils throughout. No compliance claim is made.

## (a) Staff loans: engine area `staffloans`
- Ported: `hr/pay/loan-schedule.ts` to
  `packages/engine/src/staffloans/{schedule,settle,index}.ts`.
- New: explicit remainder in the last row (`buildSchedule`), early
  settlement (`earlySettlement`, refuses a repayment above the balance),
  a row limit that throws instead of silently truncating.
- Rule pack `staff-loans` (`rules/staffloans-pack.ts`):
  `maxInstalments` 60, convention (a tuning limit);
  `loanDeductionShareBps` UNSOURCED (the ERP's 20% was labelled
  "practice"; the primary text read only says "within the maximum monthly
  deduction rate", so no figure is carried and the engine needs one from
  the company).
- Adapter: `apps/web/src/loanask/schedule.ts` (`scheduleOf`), read-only.
  It uses the same rounded-to-nearest instalment as `effectsOf`, so no
  existing figure moves. Nothing in the pay run is changed.
- Tests: `tests/staffloans-schedule.test.ts` (18),
  `apps/web/tests/unit/loanask-schedule.test.ts` (3).

## (b) Fine deductions: engine area `finededuct`
- Ported: `hr/pay/fine-deductions.ts` to
  `packages/engine/src/finededuct/{types,plan,messages,messages.ar,
  adapter,index}.ts`. Payslip wording is codes plus `messages.ts`
  (EN and AR, parity-tested).
- Rule pack `fine-deductions`: `overallDeductionCapBps` 5000 official
  (DL33_ART25, docs/research/2026-11-26-labour-law-primary.md s.5);
  `wageDaysPerMonth` 30 convention; `monthlyFineCapBps` and
  `monthlyFineCapDays` UNSOURCED (null). The primary text gives two
  conflicting readings (5% against five days), so the engine refuses to
  plan (`FINE_CAP_REQUIRED`, or `UNSOURCED_PARAM` from the pack) until the
  company supplies a cap. Limits are rounded down to the fil.
- The ERP ran without limits when none were given; that path is removed.
  The ERP's test "net pay only" now passes an explicit wide company cap.
- Added `spreadOverMonths`. Adapter `toDeductionRequests` turns a plan
  into `DeductionRequest` (kind `violation`) for the existing payroll
  deduction engine, which still applies its own caps and consent checks.
  `payroll/*` was not edited. No web or API wiring (see left undone).
- Tests: `tests/finededuct-plan.test.ts` (20).

## (c) Journal-entry tests: engine area `jet`
- Ported: `audit-pack/jet-rules.ts` to
  `packages/engine/src/jet/{types,rules,config,run,messages,messages.ar,
  index}.ts`. Works on the ledger journal header shape (entry and
  posting day, created-at instant, origin, preparer, memo, total debit in
  fils). Days are computed without the JS Date (engine purity test).
- Findings are codes plus params; `findingText` gives EN or AR. A finding
  selects a journal for a person to look at; it does not say it is wrong.
- Rule pack `journal-tests`: every threshold is `convention` (tuning,
  overridable); `weekendPattern` UNSOURCED (company supplies it, or
  `UNSOURCED_PARAM`). Holiday dates are passed in, never held.
- Wiring: `packages/api/src/ledger/reports/jet.ts`
  (`journalTestFindings`), read-only SQL up to the report's chain head,
  needs the view-pay-cost grant. No route, no audit entry (read-only).
- Tests: `engine/tests/jet-rules.test.ts` (22),
  `api/tests/ledger-jet.test.ts` (4).

## (d) Sealing: engine `sealing` (pure) plus `packages/api/src/sealing`
- node:crypto cannot live in the engine, so it is split. Engine
  `src/sealing/{canonical,fields,index}.ts`: canonical text, differences,
  `SealedFields`, the exact message text (no crypto, so
  `@payroll/engine/sealing` stays valid). API `src/sealing/{hash,seal,
  index}.ts`: SHA-256 content hash, HKDF-SHA256 seed derivation,
  Ed25519 sign and verify. Keys are passed in; nothing is generated,
  read from the environment or stored.
- Changes from the ERP: product-specific domain strings replaced by
  `payroll-seal-v1`; non-finite numbers and functions now throw
  (`SEAL_UNSUPPORTED_VALUE`) instead of becoming null; decimal and JS
  date handling dropped (bigint fils and ISO text are used);
  purpose `APPROVAL` renamed `SIGN_OFF`.
- Adapter (new file): `packages/api/src/letters/seal-adapter.ts`
  (`sealLetter`, `letterSealHolds`) over an issued letter's stored file
  hash. Not yet called by `letters.ts`: storing a seal needs a column.
  Wording claims integrity evidence only, no legal standing.
- Tests: `engine/tests/sealing-canonical.test.ts` (8),
  `api/tests/sealing.test.ts` (12, includes a pinned hash).

## (e) DNS guard: `packages/api/src/webhooks/dns-guard.ts`
- The ERP's `ssrf.ts` (lookup callback style) was not copied: MubinFlow
  already pins the connection (`pinAddress`) and has `isPublicAddress`.
  `vetHost` adds what was missing: resolve once, refuse the whole name if
  any answer is not a plain public IP (zone ids, odd spellings, empty
  answer), refuse on resolver error (`NETWORK`) or a 5 s timeout
  (`TIMEOUT`, a tuning constant), and return the vetted address to pin
  to, so a changed second answer (rebinding) is never used.
- Smallest edit in `deliver.ts`: one import, the resolve-and-check block
  replaced by `vetHost(...)`, `pinAddress: vetted.address`. A resolver
  that throws used to escape the batch; now it is a recorded failure.
- Tests: `api/tests/dns-guard.test.ts` (9); `url-guard.test.ts` green.
  `webhooks.test.ts` could not run here: the shared test database fails
  on `MIGRATION_NUMBER: two migration files share one number` (another
  item's migration), unrelated to this change.

## Controller notes
- Engine subpaths `staffloans`, `finededuct`, `jet`, `sealing` already
  exist in package.json; all four now have an `index.ts`.
- Nothing to register: no module id, nav area, state slice, demo-state key
  or audit action type. No new dependencies or licences.
- `tests/purity.test.ts` currently shows failures not from these files
  (a `"QA.from"` key in gcc-pack and chatrules, and the exports map).

## Left undone
- A policy screen or setting for fines (cap entry) and a web or API route
  that calls `finededuct` and `journalTestFindings`.
- Storing letter seals (needs a migration) and a verification page.
- Arabic wording is marked NEEDS NATIVE REVIEW.
