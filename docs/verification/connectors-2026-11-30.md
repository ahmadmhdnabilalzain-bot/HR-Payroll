# Named connectors, built 30 Nov 2026

Branch `claude/build-platform-connectors`. Not pushed, not deployed.

## LEDGER note (proposed text for the controller)

**24cv supersedes 24ci and 24cj for named connectors.** LEDGER 24cj removed
the Xero and QuickBooks layouts under 24ci ("keep clients inside the
product, no hand-off"). The owner now (24cv, gap table row 9, "Named
integrations and connectors") wants named connectors committed, so the
ruling is: 24ci and 24cj no longer bar a named connector. What 24ci kept
stays: accounting is built into the product, the client's own ledger,
chart and mapping (24bx, 24bz) are the book of record, and the generic
journal export keeps working as it was.

**Connectors are MAPPERS, not partner certifications.**
- A connector writes the journals in the column layout of a target's
  import file, and reads a supplier or customer file in that layout. It
  calls no system, holds no key and sends nothing. Each has a "Demo run".
- We never claim that the vendor certified, endorses, or is integrated
  with us, and never say "partner", "certified", "official" or
  "integration" about a vendor. The UI copy says, word for word, "Import
  layout modelled on the product's published import format; not certified
  or endorsed by the vendor." Vendor names are plain labels only (the
  registry's name column and headings), never in a sentence of ours.
- Gap row 9 stays PENDING BUILD for the live (called) side; the mapper
  side is built. Live calls need a client, a key and the vendor's terms.

## What was built

Eight connectors: Xero, QuickBooks, Zoho Books, Tally, SAP, Oracle, Odoo,
Dynamics. Per connector:

- Chart-of-accounts mapping: our account to the target's account code and
  name. Order of use: the connector's own row (set in the page), then the
  client's mapping of Setup, Accounting (24bx, read only), then a starter
  (our code and name). Rows are checked (our account exists, no text that
  starts = + - @, no blanks, length) and audited.
- Journal file in that target's own layout (date format, signed amount or
  Dr/Cr or two columns, account by code or by name, line numbers as the
  target has them). Whole fils, no floats, debits equal credits, text cells
  starting = + - @ written as text (leading apostrophe), amounts never
  guarded. Built on `buildExport` (the 24bx engine export) so the totals
  are the books' totals.
- Supplier and customer import: parse CSV in that target's column layout
  into validated rows, with row-level problems (wrong header, wrong
  column count, fixed column value, empty name or code, email, phone,
  currency, terms, duplicate code or name, formula text, length).
  Fictional demo data only; a sample file and a sample with three faults.
- Demo run: makes the file, writes it, reads the written text back as the
  target would, checks records, debits and credits against the books,
  then logs file name, SHA-256 of the exact bytes, records, debit and
  credit to the connector's run log and one audit line. A refusal writes
  nothing. With no posted journal in the dates the run uses two fictional
  sample journals (said so on the page and in the log).
- Error log: every row-level problem of every run, newest first.
- Hide amounts: no journal file is made while amounts are hidden (the
  button is off and the page says why, as 24bx); the log's debit and credit
  go through `Money`; the audit line carries no amount. A party check holds
  no amount, so it stays available. The IT manager sees no connector.
- Explain drawer for the file's totals (each journal's debits added, equal
  to the file's debits).

## Routes and who sees it

- `#/setup/connectors` (registry, eight rows, each opens its connector) and
  `#/setup/connectors/<id>` (xero, quickbooks, zoho, tally, sap, oracle,
  odoo, dynamics). Area `setup.connectors`, Setup, Connections, HR and the
  General manager, `noIt`. Setup.tsx got one line to route `connectors`.
- The journal export page `#/ledger/export` and Setup, Accounting are
  unchanged; `ledger-export.spec.ts` is not touched.

## Files

- Engine, `packages/engine/src/ledger/connectors/`: `types.ts`, `table.ts`
  (shared table, validation, read-back), `lines.ts`, `csv.ts`, `party.ts`
  (party reader, sample files), one file per target (`xero.ts`,
  `quickbooks.ts`, `zoho.ts`, `tally.ts`, `sap.ts`, `oracle.ts`, `odoo.ts`,
  `dynamics.ts`), `index.ts`; exported through `ledger/index.ts`.
- Web, `apps/web/src/connectors/`: `module.ts`, `areas.ts`, `model.ts`,
  `state.ts`, `audit.ts`, `words.ts`, `run.ts`, `explain.ts`, `useConn.ts`,
  `ConnectorsView.tsx`, `ListPage.tsx`, `DetailPage.tsx`,
  `MappingPanel.tsx`, `RunPanel.tsx`, `ImportPanel.tsx`, `Logs.tsx`,
  `connectors.module.css`.
- Shared files touched: `apps/web/src/setup/Setup.tsx` (one route line),
  `apps/web/scripts/e2e-shards.mjs` (`connectors` added to the `setup`
  shard), `apps/web/tests/unit/kernel-registry.test.ts` (area
  `setup.connectors`, action `conn-log`, state keys `connLog` and
  `nextConn`, 17 slices), `apps/web/e2e/leak-routes.d/connectors.json`.

## Tests

- Engine `tests/ledger-connectors.test.ts`: all eight layouts, totals tie
  and read back, formula text, guards (empty, unbalanced, negative,
  unmapped, not tied), whole fils, party import clean and with faults,
  wrong layout, short rows, quoted commas.
- Web `connectors-rules.test.ts` (registry, mapping order, refusals,
  demo run, party check, reducer, audit, who may see) and
  `connectors-words.test.ts` (en and ar parity, same placeholders, the
  notice, no claim words, vendor names only as labels), plus
  `kernel-registry.test.ts`.
- Playwright `connectors.spec.ts` in the `setup` shard, desktop and phone.

RESULTS_PLACEHOLDER

## What remains

- No live call to any system (by design): needs a client, a key, the
  vendor's terms and a sign-off. Gap row 9 remains for that part.
- Layouts are modelled on published import formats from memory of their
  documentation; before a client uses a file, its accountant should test
  it in their own system. Tax columns are left at "Tax Exempt" or blank.
- Mapping rows of a connector are audited but do not need a second
  person's sign-off (the client's mapping of 24bx still does).
- Arabic wording is authored by Claude (advisor method), marked NEEDS
  NATIVE REVIEW.
- The Zarqan golden text gains the new route; regenerate it with the other
  branches' changes when merging.
