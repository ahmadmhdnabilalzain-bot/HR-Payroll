# Expense category map: the API side (spec note, LEDGER 24bn)

Status: a note, not built. The owner ruled (24bj, item 7) that the map is
built and configurable per client. The engine and the web demo are built
(LEDGER 24bn). The API is not touched, because its expense claims do not
reach the ledger today. This note says what is needed when they do, so the
next step is a slice and not a debate.

## What is true today

- `packages/api/src/expenses/*` has categories, claims, limits, receipts,
  approval and the reimbursement list for the pay run. A search of that
  folder and of `routes/expense*.ts` finds no import of a journal, a
  posting rule or the ledger.
- The posting events are a closed list: `POSTING_EVENTS` in
  `packages/engine/src/ledger/rules.ts`. The database pins the same list
  in two check constraints (migrations 1850 and 1851), the contract has a
  wire list for rule proposals, and `posting-event-lists.test.ts` holds
  all three equal. Adding an event is a migration (2032 or higher; 2011,
  2012, 1813 and 1814 are reserved; check the folder first) and a contract
  change, together. That is why the claim rule in the engine uses the bill
  event's shape and is not an event of its own yet.

## What the engine now offers (pure, tested)

- Rule pack `ae-expense-map` (`EXPENSE_MAP_PACKS`): 23 categories, five flat
  keys each (`map.<code>.account`, `.vat`, `.receipt`, `.route`,
  `.d17case`) and `map.fallback.account`. Every param is a convention,
  labelled "design choice, not law", and every receipt category starts on
  the tax code `UND` ("Not decided").
- `resolveExpenseMap(code, date, overrides)`: the entry of one category.
  An unknown category falls back to 6690 with a finding; it never throws.
- `validateExpenseMap(overrides, { accounts, taxCodes })`: the account
  exists, is open, is an expense and is not pay-confidential; the tax code
  is in the company's table (`none` only for mileage and per diem); route
  and Decision 17 case are known.
- `expenseClaimPosting(lines, date, overrides, open)` with
  `EXPENSE_CLAIM_RULE` and `EXPENSE_PAID_RULE`: a claim's lines to the
  engine's own `PostingEventInput`, evaluated by `evaluateRule`. Only the
  VAT entered goes to 1415; none is worked out.

## What the API needs when claims reach the ledger

1. A posting event for a claim and for its repayment (`expense-claim`,
   `expense-paid`, terms `claim.net`, `claim.vat`, `claim.gross`), in the
   engine list, the contract wire list and the two database constraints at
   once, with `posting-event-lists.test.ts` updated in the same change.
2. A pure function from an approved `ExpenseClaim` to the event input. Its
   shape is `expenseClaimPosting`: for each item, the category code (from
   `expense_categories.code`), the net (`amount - vatAmount`) and the VAT
   entered. Mileage and per diem items carry VAT 0.00 by contract. A VAT
   amount without a TRN stays flagged (`VAT_WITHOUT_TRN`) and still goes
   to 1415, as Appendix B says.
3. Override storage: no new table. The overrides are the settings of one
   module, id `expense-map`, in `tenant_module_settings` (migration 2003),
   as `{ version, overrides: { "<key>": value } }`. They change through the
   tenant module settings service, which validates (the function above,
   fed from `ledger_accounts` and `tax_codes`), writes the audit line and
   needs a second person on the approval spine, exactly as the web demo
   does. A change applies to claims approved after it; a claim already
   approved keeps the account it was posted to.
4. A chart check. A company that chose its chart before 24bn does not have
   the 15 new accounts or 6690, because choosing a template copies the
   chart. Before the map is used for such a company, the accounts must be
   added (a one-time, signed-off add of the missing accounts), or posting
   must hold the claim as an exception when the account is not open
   (`ACCOUNT_NOT_OPEN`). It must never post to a guessed account.
5. Findings on the journal: `CATEGORY_NOT_MAPPED`, `ACCOUNT_NOT_OPEN` and
   `VAT_ON_RATED_KIND`, shown in words, none blocking.

## Open points (not decided here)

- Whether a reimbursement may travel with payroll outside the WPS file
  (ruling 1, still unsourced). The repayment rule only moves 2130 to 1090.
- Every VAT code and every account is a starting choice for the company's
  accountant to confirm. Nothing here says a VAT amount can be taken back.
- Per employee group or cost centre accounts are not in version 1. A
  department is already a dimension on a journal line.
