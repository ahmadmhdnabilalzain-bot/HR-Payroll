# E-invoicing readiness: verification, 30 Nov 2026

Branch `claude/build-finance-b-einv`. Module `apps/web/src/einvoice`.

## What this is, and what it is not

A set of checks over the invoice data the demo holds, a readiness page
with the e-invoicing dates from the engine's rule pack, a PDF of that
report on the letterhead, and a generic structured export (JSON and XML)
with a SHA-256 checksum.

It is a generic structured export. No accredited service provider is
appointed or connected. Nothing is sent to or accepted by any authority.
The export layout is MubinFlow's own and neutral; it is not the format of
any authority or provider, and a file in it is not an e-invoice. No page,
file or audit line claims that anything was received, accepted, valid or
ready for filing. The same sentence is on every page of the module
(`words.ts`, key `honest`), in English and Arabic, and in the file itself
(`notice`).

## Routes (Reports, Finance links; HR and General manager; IT excluded)

| Route | Area id | Page |
| --- | --- | --- |
| `#/einvoice` | `einvoice.readiness` | Counts per check, dates and rules, revenue band, PDF |
| `#/einvoice/checks` | `einvoice.checks` | Each failing invoice with what to fix |
| `#/einvoice/invoice/<id>` | (under checks) | One invoice, its lines, its findings |
| `#/einvoice/export` | `einvoice.export` | JSON and XML, checksum, verify a file, log |

None has a count, a bell row or a To do row, so "Waiting for a decision"
stays 4. Finance seats join through `nav/seats.ts` (the one shared list);
the view already admits any seat that may open Supplier bills.

## The checks (`checks.ts`, pure, integers only)

Invoices read: the 11 fictional sales samples (`seed.ts`, with faults left
in on purpose) and the supplier bills of Payables that were not declined
(5 in the untouched demo).

1. Mandatory fields: number, issue date, both names, at least one line;
   per line a description, a net above zero, a decided tax code, the tax
   entered.
2. TRN: both present and exactly 15 digits. The shape is the engine's
   own stated assumption (`tinFromTrn`), not a sourced rule; the page says
   so in the explain drawer. No check digit is tested.
3. Tax lines: standard-rate tax must equal net times the rate (rate from
   `vatRatesOn` on the invoice date, in basis points) to within one fils
   (bigint arithmetic). The tolerance exists because the engine marks the
   level of rounding (line or document) as not stated; anything within
   one fils of the exact figure is rounded either way, so nothing
   unverified is decided. Zero, exempt and out-of-scope lines must carry
   no tax. A printed total must equal net plus tax.
4. Numbering: no number used twice by one seller; sales numbers split into
   series and serial, a gap is flagged on the invoice after it (with the
   first missing number), and a higher number dated earlier than a lower
   one is flagged. A supplier's own numbering is checked for duplicates
   only (it is theirs, not ours).
5. Dates: real ISO dates, issue date not after the demo date, due date not
   before the issue date.

Each finding links its invoice (`RowLink`; a sales invoice opens
`#/einvoice/invoice/<id>`, a supplier bill opens its Payables page) and
carries a sentence saying what to fix. Sentences hold no amount; stated
and expected tax are shown beside them through `Money`, so Hide amounts
masks them.

Untouched demo result (16 invoices): fields 15/16 (one draft bill with the
tax code undecided), TRN 14/16 (one buyer TRN of 14 digits, one missing),
tax 15/16 (one line), numbering 13/16 (a gap, a duplicate pair), dates
15/16 (one invoice dated after the demo date); 11 invoices with nothing to
fix.

## Readiness dates (`readiness.ts`, `explain.ts`)

Every row is read from the `ae-einvoicing` pack (`EINVOICING_PACKS`):
value, status (official, secondary, convention, unsourced) and the source's
own note and address. Press a value to open the explain drawer with the
rule, its source and its status. Nothing is compared with today and no
date is called due, late or met. `ftaReportingDeadline` is unsourced in the
pack: the page shows "Not computed: no source found" and the drawer says
no value is held. The issue window is shown as secondary. The company's
band comes from `einvoicingDeadlines` only when a revenue is typed (kept on
the page, not stored); empty, it says "Not worked out". Hide amounts masks
the revenue field and the threshold and shows no band.

## PDF report (`pdf.ts`)

Built on the shared letterhead (`apps/web/src/pdf`), English and Arabic
(`lang`, Arabic strings from the same words file). Holds counts, the five
checks, the dates with status and source, what to fix per invoice, the
plain statement, and the sample note. No invoice amount; the threshold is
the one amount and is masked by `hideAmounts`. Taking it writes an audit
line.

## Export (`exportFile.ts`)

Schema `mubinflow.invoice-export` version `1.0`, XML namespace
`urn:mubinflow:invoice-export:1`. Fields are listed on the export page.
Deterministic: fixed order (sales then supplier, then issue date, number,
id), fixed key order, no clock and no random part, LF line ends, money as
integer fils (`netFils`, `vatFils`, `grossFils`), each invoice carries its
five check results as codes. The checksum is SHA-256 (`sha256Bytes` from
`@payroll/tenant`) of the exact bytes handed over; the page shows it before
download. "Verify a file" reads a chosen file in the browser, compares it
with a checksum typed or taken from the page (case and spaces ignored), and
says match or no match; a changed file never matches. Nothing leaves the
browser. Hide amounts disables both downloads (a file with amounts is not
made).

## Audit trail

One reducer action `einv-log` writes an append-only log entry (kind export
or verify) and one audit line each: "made a JSON file of N checked
invoices ... checksum ... A generic structured export: nothing was sent to
any authority or provider", the same for XML and for the PDF report, and
"checked the file ... it matches / does not match". Lines hold the file
name, the count and the first 16 checksum digits; never an amount or a TRN.

## Registration and shared files touched

- `kernel`: module `einvoice` (section, slice `einvoice`, action `einv-log`,
  three areas, audit writer). `tests/unit/kernel-registry.test.ts` ADDED
  lists gain `einvoice` section, `einv-log`, the three areas, state key
  `einvoice`, and `slices: 17` (was 16): append-only edits.
- `module-state.test.ts`: no entry needed; the module holds no module-level
  `let` or `var`.
- `scripts/e2e-shards.mjs`: one new line, shard `einvoice`.
- No change to `nav/areas/index.ts` (areas come through the module).

## Tests

- Unit: `tests/unit/einvoice-checks.test.ts` (each check, fils edges,
  gap, duplicate, order, the seeded faults), `einvoice-export.test.ts`
  (determinism, order, schema, XML escaping, SHA-256 known vector, verify,
  log reducer), `einvoice-readiness.test.ts` (pack rows, unsourced stays
  uncomputed, band only from revenue, explain contract), 
  `einvoice-words.test.ts` (en/ar parity and placeholders, Arabic letters,
  no approval or validity claim, "accept" only in the one statement, areas
  keep IT out).
- E2E: `e2e/einvoice-readiness.spec.ts`, shard `einvoice`, desktop and
  phone: counts, statement, date drawer with source, unsourced rule,
  revenue band, links from checks to invoices and to a supplier bill, PDF
  download, JSON and XML download, checksum, verify (match and changed),
  audit trail lines, Hide amounts.

## What remains

- Arabic is authored by Claude, marked NEEDS NATIVE REVIEW.
- The sales invoices are fictional samples; there is no sales ledger in
  the demo yet. When one exists, `docs.ts` is the one place to read it.
- The 15-digit TRN shape and the one-fils tolerance are conventions, not
  sourced rules. The UAE field list is not applied (the engine marks it
  unverified); a real mapper and an appointed provider are later builds.
- Finance seats: add the three area ids to the grants in `nav/seats.ts`
  when the controller merges that list.
