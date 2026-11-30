# ERP port item 3: Arabic numbers and letter values

## Ported
| ERP file | MubinFlow file |
|---|---|
| lib/arabic-numbers.ts | packages/engine/src/arabicwords/{numbers,lexicon,amount}.ts |
| server/letters/arabic-values.ts | packages/engine/src/arabicwords/values.ts |
| both tests | packages/engine/tests/arabicwords-{numbers,values}.test.ts |

Engine area name for the subpath export: `arabicwords`
(`@payroll/engine/arabicwords`; the export already exists in package.json).

Changes from the ERP code:
- Amounts take bigint `Fils`; the whole-number API takes bigint. The sign
  is ignored (as before). Nothing is rounded: the ERP "rounds to the
  nearest fils" tests have no counterpart (fils are exact); a test shows
  99.99 and 100.00 stay distinct.
- Gender added: masculine and feminine numerals (1 and 2 agree, 3 to 10
  take the opposite form, teens follow), driven by the counted noun's
  `gender` in the pack. Feminine forms are new, tested, unreviewed.
- Currency nouns, limit, month names, titles, time words and
  nationalities are data in a rule pack, not constants in code.
  The numeral vocabulary (units, tens, hundreds, thousand, million) is
  the language itself and stays in `lexicon.ts`.
- Dates are ISO civil dates, not `Date` (no clock, no time zone work).
  The caller picks the calendar day. `monthsBetween` was not in the files
  copied, so `wholeMonthsBetween` was written to the same results
  (all nine ERP service-length cases pass).
- English words added (`englishAmountInWords`), for English letters.
- Unlisted currency, out-of-range number: `EngineError`
  `UNKNOWN_CURRENCY`, `NUMBER_OUT_OF_RANGE` (replaces `RangeError`).
- Errors carry no English prose to users; Arabic files start with the
  NEEDS NATIVE REVIEW comment. No `messages.ts`: the engine has no
  user-facing sentences, only the words above.

## Rule pack
`rules/arabicwords-pack.ts` (id `arabic-words`, version 2026-11-30,
effective from 2026-01-01) plus `rules/arabicwords-nationality-pack.ts`.
Every param is status `convention`, source `ENGINE_CONVENTION`
(language data authored by Claude, not law, not native-reviewed). Keys:
`AED.major.*`, `AED.minor.*`, `AED.minorPerMajor`, `AED.en.*`,
`maxWholeNumber`, `month.1..12`, `yearWord.*`, `monthWord.*`,
`service.*`, `title.M/F`, `nationality.<english adjective>`.
`arabicWordsPackOn(date)` selects the pack; `requireParam` allows an
explicit override. Only AED is listed; another currency needs a new
param set (unknown code is refused).

## Wiring (adapter)
- NEW `packages/api/src/letters/amount-words.ts`: derives
  `input.amountWords` (the letter's language), `input.amountWordsEn`,
  `input.amountWordsAr` from a typed `input.amount`.
- NEW `packages/contract/src/merge-fields-words.ts`: the four merge fields
  (`input.amount` money; three words fields, text). Not salary fields.
- One import plus one spread line in `contract/src/merge-fields.ts`; one
  import plus one call in `api/src/letters/values.ts`.
- Today's letters do not change: no starter template uses the new
  placeholders, and with no `input.amount` typed the value set is
  identical (tested). Typed text for a words field is dropped, so the
  words always follow the figure. No policy switch was needed: a field
  only has a value when someone types the amount.
- Cheques and payment letters: none exist in api or web (only the word
  "cheque" as a payment method label), so there was nothing to wire
  beyond the letter fields. The web mail-merge (`apps/web/src/mailmerge`)
  is a separate demo field set; not touched. Remaining: add the
  placeholder to a payment-instruction starter, and a web field, when a
  template needs them.

## Tests
engine 135 (numbers 114, values 21), api 7 (`tests/amount-words.test.ts`).
Contract `documents-schemas` (13) and api `starters` (4) still pass.
Engine tsc shows no errors in these files (other areas have their own).

## Register
No module ids, nav areas, state slices, demo keys or audit action types.
No new libraries. Controller: nothing further for the subpath.
