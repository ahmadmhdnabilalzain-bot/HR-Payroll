# ERP port 1, item 1: import engine

Engine area name for the controller: `importer`
(`@payroll/engine/importer`; the subpath export is already in
`packages/engine/package.json`).

## Ported (ERP file -> MubinFlow file)

| ERP | MubinFlow | What |
|---|---|---|
| `server/imports/csv.ts` | `packages/engine/src/importer/csv.ts` | byte decoding (UTF-8, UTF-16, Windows-1256), delimiter detection, strict reader that refuses an unclosed quote with its line, cell cap, formula guard (`safeCell`, `unsafeCell`, `toCsv`) |
| `server/imports/fields.ts` | `importer/values.ts`, `importer/fields.ts` | header matching and auto-map, number-format detection (point, comma, undeclared, mixed), date reader (ISO text out, day-first or month-first, spreadsheet day count), cell and row checks that return a code plus string params |
| `server/imports/checks.ts` | `importer/checks.ts` | IBAN mod-97 with a per-country length, tax number check, cross-row duplicates, debit and credit balance in fils |
| (new) | `importer/rules.ts`, `rules/import-pack.ts` | the limits, read from a rule pack |
| (new) | `importer/messages.ts`, `messages-en.ts`, `messages-ar.ts` | EN and AR wording keyed by finding code, plus `renderFinding` |

Tests: ERP `csv.test.ts`, `fields.test.ts`, `checks.test.ts` translated
scenario for scenario into `packages/engine/tests/importer-csv.test.ts`,
`importer-fields.test.ts`, `importer-checks.test.ts`, plus
`importer-messages.test.ts` (key and placeholder parity, no "approved").
68 engine tests, all passing; `tsc --noEmit` clean for these files.

Changes from the ERP (all forced by the port rules):

- Money: `cents()` became `parseFilsText()` returning `Fils` (bigint),
  half away from zero at the third decimal; `balanceOf` and
  `debitCreditProblem` work on `Fils`; `money2` became `formatFilsPlain`.
- Errors: `CsvFormatError` became `EngineError` with codes
  `IMPORT_CSV_UNCLOSED_QUOTE` (detail `line`) and
  `IMPORT_CSV_TOO_MANY_CELLS`. Tests assert code and line, not wording.
- Text: no English in logic. Cell problems are `{code, params}`; one
  deviation: the two "decimal separator" findings have an `_EG` variant
  (with an example value) and a plain one, so the sentence never carries
  an empty example. `column` for the enum message is passed lower case.
- Dates: `parseDate` returns an ISO string, not a `Date`; no clock.
  `isoDay` checks use the engine's `daysInMonth`.
- Constants moved to the pack (below). `normalizeTrn` became
  `normalizeTaxNumber`, and its digit count has no value (see below).

## Skipped

- `import/erp/server/imports/references-plan.ts`, spreadsheet readers
  (`spreadsheet.ts`, `ods-read.ts`): not in this item; they need zip and
  xml libraries.
- ERP `read` typed readers and `isoDay` helper (loader glue, no use here).

## Rule pack `import-checks` (`rules/import-pack.ts`, version 2026-11-30)

All are `convention` from `ENGINE_CONVENTION` (reading conventions, not
law): `importYearMin` 1900, `importYearMax` 2100, `importSerialMin`
20001, `importSerialMax` 79999, `importIbanLengthAE` 23.
`importTaxNumberDigits` is `unsourced` with no value: no source was read
for it, so `normalizeTaxNumber` throws `IMPORT_TAX_DIGITS_UNSET` unless
the caller supplies an override. Tuning limits kept as named constants
with a comment: `MAX_CSV_CELLS` (2,000,000) and `MAX_TEXT_LENGTH` (500).
No new source id was needed.

## Wiring into the people import (`apps/web/src/dataimport`)

- New file `engine-bridge.ts`: `extraPeopleFindings(table, mapping, on)`
  and `sayExtra(lang, finding, label)`. It reads the already-read table
  and runs two engine checks that the existing import does not have:
  (1) an IBAN that passes check digits but has the wrong length for its
  country (an AE one that is not 23 characters); (2) one account on two
  rows (`duplicateProblems` with the value hidden). A bank value is never
  put in a finding.
- Findings are notes, not rejects: they never change a row status, a
  count, a batch or what a commit writes. That is why the outputs
  cannot change when the policy is off, and the test shows `dryRunPeople`
  is identical before and after.
- Policy `dataimport.extraChecks`, off by default. Edits to existing
  files, each the smallest possible:
  - `state.ts`: `ImportSettings.extraChecks?: boolean` (optional, so a
    state saved earlier reads as off), `DI_INITIAL` sets it `false`, the
    `di-settings` action takes an optional `extraChecks` (when absent the
    value is kept) and the reducer treats a change of it as a new
    version. **State slice field added: `diSettings.extraChecks`.**
  - `SettingsPage.tsx`: one more checkbox, id and note.
  - `strings.ts`: `extraId`, `extraLabel`, `extraNote`, `extraRow`, EN
    and AR (this module keeps its own `say()` word table, not
    `i18n/<ns>.ts`; I followed the module).
  - `Flow.tsx`: one import, one state value set in the dry run, and a
    short list printed above the counts when the policy is on. Balances
    files get no extra pass (no extra check applies).
- Reuse: the ERP's reader duplicates `norm.ts` and `table.ts` (cell
  cleaning, Arabic digits, date and amount reading, delimiter and quote
  handling in `lib/csv.ts`), so the bridge uses `norm.ts`
  (`normaliseIban`, `cleanText`) and `table.ts` (`cellOf`) and ports
  only what is new: the per-country IBAN length and the cross-row
  duplicate. The engine's own CSV and field readers are available
  to later callers but are not substituted into the existing flow
  (that would change today's outputs).
- Tests: `apps/web/tests/unit/dataimport-engine-bridge.test.ts`, 7
  tests (findings, value never shown, no change to the dry run, policy
  default off, versioned and idempotent save, role refusal). Passing.
  `dataimport-parse.test.ts` still passes. `dataimport-module` and
  `dataimport-render` could not load in my run because another item's
  file (`src/reports/builder/analysis-bridge`) did not exist yet; they
  need a re-run by the controller.

## For the controller to register

- Subpath `@payroll/engine/importer`: already present.
- Audit: no new action type. The existing `di-settings` line ("saved
  version N of the data import settings") covers the new setting.
- Demo-state keys: none new; `diSettings` gains `extraChecks`. The check
  in `kernel-registry.test.ts` lists slice keys only, so it is unaffected.
- No new npm dependency.
- Not done: Arabic text is authored by Claude and marked for native
  review; no browser (Playwright) run of the settings page.
