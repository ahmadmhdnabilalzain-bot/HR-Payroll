# Decision: payables gaps (ageing, supplier test, reviews, XML)

Date: 30 Nov 2026. Status: decided by the build session (task 33); open
to the owner's ruling. Closes the cuts listed in LEDGER 24aa.

## What "supplier threshold test" means (found in the repo)

The parent spec (`docs/specs/2026-11-29-finance-bookkeeping.md`, supplier
verification, and review F24) describes it: per supplier, the rolling
total of its bills over a window is read against amounts, and a supplier
whose total passes the bank-letter amount needs a bank letter on file; a
higher amount takes away the small-invoice exception. The rulebook
summary names three amounts and leaves the window and the cash limit as
empty parameters. The text of the decision itself was not read from a
primary source here, so the product ships no figure.

Built: the company enters its own window in months and its three amounts
(`manage-rules`); until the window and the bank-letter amount are
entered the test answers "not computed" and says which is missing. The
total is the sum of stored gross totals of booked AED bills (a credit
note counts as minus) by issue date in the window ending on the date
asked. "Passes" means strictly more. A supplier with a verified
`bank-letter` check on or before the date counts as having the letter.
The small-invoice amount is stored and shown; the exception itself is
a per-bill judgement left to a person (the flag `high-total` says it is
gone for that supplier). Nothing is blocked: it is a flag for a person.

## Ageing

Booked bills in AED only (another currency cannot be submitted yet).
Buckets by days past the due date: not due, 1-30, 31-60, 61-90, over 90,
and no due date. Amounts are the stored gross totals summed in the query,
never recomputed from lines. A payment proposal moves no money, so it
does not reduce the amount owed. A bill booked after the date asked is
left out; a bill reversed since is out (the report reads stored state).

## Supplier IBAN

A UAE IBAN is checked on entry: 23 characters and ISO 13616 mod 97 (the
contract function the salary-file validator agrees with). The refusal is
`SUPPLIER_IBAN_INVALID` and names the rule, not the number. A foreign
detail has no IBAN and is not checked.

## Field reviews

A mark (confirmed, or needs a fix) per field of a bill, who and when,
append-only; the latest mark of a field is in force. Allowed while the
bill is a draft or waiting for sign-off. It does not replace the sign-off
on the spine. The list also says which fields a reader was not sure of
that nobody has confirmed.

## XML on files

`application/xml` is accepted by `POST /v1/files` only with
`purpose: "payables"`, decided from the bytes (UTF-8, starts with the XML
declaration, no type declaration, no entity, not SVG or HTML) and can be
attached only to a bill. Nothing else serves such a file back.

## E-invoicing readiness (slice F storage)

`einvoicing_readiness` holds what a person entered for an entity: scope
(unset, in, out), revenue, the date a provider was appointed, a note. The
GET also returns the engine's scope flag, labelled "Flag only, not
computed here". No date is compared with today and nothing says that any
authority accepted anything.
