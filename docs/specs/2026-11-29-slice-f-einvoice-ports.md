# Slice F: e-invoicing scope and ports (short spec)

Date: 29 Nov 2026. Parent: `2026-11-29-finance-bookkeeping.md` 3.16 and
slice F. The parent spec is clear on intent and silent on a few edges;
this page fixes those edges and keeps the slice small.

## Scope of this build

Engine only, pure, under `packages/engine/src/ledger/einvoice-*.ts`. No
migration, no route, no screen. Reasons: the tables the parent names
(`einvoices`, `einvoice_sends`, `einvoice_cursor`,
`einvoicing_readiness`) belong to Plan 12, which is not on this branch;
the screen is another agent's.

## What exists after this slice

1. A data file for the dictionary (`einvoice-dictionary.ts`): version
   word, status, fields, rules. The shipped value is `none`: no fields,
   no rules. The UAE data dictionary was not found (register Q12), so
   nothing is transcribed into code.
2. `checkDocument(dictionary, document)`: with no dictionary it answers
   `not-validated` with the reason `NO_DICTIONARY`. With a dictionary
   loaded it checks only that each field the data marks required is
   present, and answers `checked` (never "valid"): the rules are data
   and no rule interpreter is built.
3. `EInvoiceMapper` port. The default (`NULL_MAPPER`) refuses to emit
   XML (`code: "UNVALIDATED"`) and says the dictionary version it holds
   (`none`). An issued document is never edited: `planCorrection` says
   "credit note" and refuses an edit of an issued document.
4. `AspConnector` port with a null and a fake implementation. The
   method names and result shapes are those of Plan 12's
   `EInvoiceProvider` (`send`, `fetchInbound`, `status`; results
   `accepted`, `rejected`, `unavailable`) so the two merge into one
   when Plan 12 lands: keep Plan 12's, alias this one to it. The null
   connector answers `unavailable` and fetches nothing. The product
   never becomes a service provider.
5. `scopeFlag(revenue, asOf)`: wraps the existing
   `einvoicingDeadlines` and returns the band and the two dates the rule
   pack returns, with the label "Flag only, not computed here".

## Decisions on the edges

- No comparison with today. The flag never says a date is due, past or
  overdue; whether it has passed is not settled (register row to be
  added). The caller shows the dates and the label.
- No fine figure. `appointmentFineExposure` is not called; an exposure
  is a Plan 12 screen concern and is not surfaced here.
- The field list, the participant scheme and the predefined buyer
  endpoint are not written in code. A scan test reads the slice's files
  and fails on any of them, on the words "valid" and "compliant", and on
  a clock read.
- Per-entity storage of the scope (revenue band entered by a person, the
  provider appointment date) waits for Plan 12's `einvoicing_readiness`.
  Until then the function takes the revenue as an argument.

## Acceptance (as tests)

- No dictionary: `checkDocument` answers `not-validated`; the null mapper
  refuses to emit; nothing is returned that looks like XML.
- Issued document: an edit is refused; the plan is a credit note.
- Scope flag: dates come from the pack, the label is present, an unknown
  revenue gives band `unknown` with no dates, and no date is compared
  with the clock.
- Null connector: unavailable, no inbound; fake connector: records what
  it was sent and dedupes on the idempotency key.
- Scan test as above.

## Not built (residual)

Storage and screen for the scope switch and its alerts; the dictionary
data (blocked on obtaining it); the rule interpreter; the real mapper;
an accredited provider (owner and counsel decide). Re-open when the
dictionary and a provider are obtained.
