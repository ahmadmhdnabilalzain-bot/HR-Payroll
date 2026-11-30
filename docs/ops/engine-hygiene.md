# Engine hygiene notes (LEDGER.md section 7)

Status key: FIXED, PINNED (behaviour recorded by a test, decision open),
OPEN-OWNER (needs an owner or counsel decision). No computed figure,
headline or snapshot value changed.

1. Purity test misses an aliased global. FIXED.
   `packages/engine/tests/purity.test.ts` now also flags a bare `console`,
   `process` or `Math` (the start of an alias or destructuring),
   `globalThis`, `eval(` and `Function`; `Date` was already banned on any
   mention, so `const D = Date; D.now()` is caught. String literals are
   blanked first, so a column title such as "Posting Date" is text. The
   self-test plants `const c = console; c.log(1)` and nine more; the real
   source passes.
2. `nationalsExcluded` source id. FIXED (id only). `UAE_GOV_EOSB` (the u.ae
   end-of-service page) already exists in `sources.ts`, so the rule points at
   it instead of `LAW_33_2021`. Status stays "official"; the source note
   already says it is a government summary, not the legal text. The page was
   not re-fetched in this change; the earlier fetch is the ledger's. The
   pack test now expects the new id.
3. Weaker-status rank (secondary or convention). PINNED, OPEN-OWNER:
   owner/counsel decision. Today the engine ranks official, secondary,
   convention, so convention is weaker. Gratuity case files declare their
   status by hand: the one-year, seven-years and two-year-cap cases say
   "secondary" while their traces also hold convention rules. The test in
   `tests/cases.test.ts` ("weaker-status rule is pinned") records both.
4. Not-eligible line lists only the one-year minimum. FIXED. The trace line
   now carries `endDateRule` and `leapDayRule` inputs and the two rules
   (`endDateInclusive`, `leapDayAnniversary`); the English and Arabic
   explain messages name them. Tests: `gratuity.test.ts`, `explain.test.ts`.
   The `reason` string and the contract example are unchanged. Arabic
   wording needs a native speaker.
5. `NO_PACK_FOR_DATE` wording. FIXED for gratuity. The message now reads
   "no rule pack is effective on D: leavers before 2022-02-02 are not
   modelled" (the date is taken from the earliest pack). The generic
   `selectPack` message for other packs is unchanged. Errors have no Arabic
   form in the engine, so there is no Arabic text to match.
6. Arabic status words joined with ",". FIXED. `explain.ts` joins with "،"
   for Arabic. The other Arabic list (`cli-text.ts`) already did. Test in
   `explain.test.ts`.
7. Package exports point at `.ts`. OPEN-OWNER, documented only: fine under
   tsx, vitest or a bundler, not plain Node. Revisit when Plan 2 picks a
   runtime. `package.json` is untouched.

Not from this list: two engine tests fail in the working tree for reasons
outside these edits (`no-tax-figures` on `ledger/connectors/dynamics.ts`,
word "certified"; `payroll-contrib-proration`). Both files are untouched.
