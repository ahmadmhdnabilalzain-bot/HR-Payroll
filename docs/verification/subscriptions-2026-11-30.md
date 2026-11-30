# Subscriptions and recurring billing (30 Nov 2026)

Branch claude/build-subscriptions. Gap 5 of docs/catalogue (FIN-09). The
master has the module ON; there is no switch. No price, date promise or
compliance claim appears anywhere in it. Data is fictional.

## What was built
- Engine maths, pure, whole fils: packages/engine/src/subscriptions.ts
  (cycle months, rounding half up, billing periods cut at the term,
  change-of-plan proration, revenue spread by days with cumulative
  rounding so the parts add up exactly, MRR, ARR, churn).
- Module apps/web/src/subscriptions (module.ts via defineModule, slice
  `subs`, section `subscriptions`): contracts, billing runs, pauses and
  resumes, upgrades and downgrades, renewals, cancel, custom plans,
  revenue runs with take-back, audit line per action, seat/role access
  (HR, GM, finance seats; never IT, manager, employee, read-only).
- Four industry templates as data (templates.ts): facilities, gym,
  insurance renewal, software service; `validateTemplate` is the schema
  check; a unit test runs a fifth template, pure data, through the flow.
- Routes: #/subscriptions (overview with MRR, ARR, churn tiles and explain
  drawers), /contracts, /contracts/new, /contracts/:id, /billing,
  /renewals[/:id], /plans, /statements[/:id] (customer statement, PDF
  and CSV through ReportPage).
- Sales link (contract rules 1 to 4): ports.ts with fallback; the real
  port and the effect are wiring/subscriptions-sales.adapter.ts. A billing
  run makes DRAFT sales invoices (VAT by the engine's rule pack, as Sales
  does); this module never issues one. With Sales off, contracts, schedule
  and tiles still work and no draft or journal is made.
- Books (through ledger/books.ts, one added line): issued invoice defers
  its net (Dr 4010 Cr 2420), each month earned books Dr 2420 Cr 4010, a
  voided invoice releases the rest. One journal per event, stable ids,
  taking a step back removes its journal. New account 2420 Deferred
  revenue in the demo chart and packages/api accounts.json.
- Reminders: To-do and bell rows a month (template data) before a term
  ends, only for contracts made in the demo, so the untouched demo is
  unchanged. Reminder window also flagged on the Renewals page.

## Tests
- Engine: packages/engine/tests/subscriptions.test.ts (8).
- Web unit: subscriptions-state (25), subscriptions-books (14),
  subscriptions-misc (12: templates, insight, audit, access, Arabic parity,
  import boundary); registry, module-state and chart-drift tests updated.
- E2E: apps/web/e2e/subscriptions.spec.ts in its own shard
  `subscriptions` (desktop and phone: every page has a heading; bill,
  second person signs off, revenue booked, journal visible; Hide amounts).
- Leak-route lists regenerated (LEAK_ROUTES_WRITE=1).

## Headline figures
Unchanged: seeded contracts have no Sales invoice, so they post nothing
and touch no pay run. The chart page gains one line (2420); the two golden
text files change by that wording only (see Decisions).

## Goldens
Not overwritten. A fresh walk of the demo differs from the committed
golden text files in thousands of lines that have nothing to do with this
module (the files were already behind this base), so regenerating would
hide other branches' changes. Headline figures appear with identical
counts in old and new. This module adds the three Subscriptions nav
labels and its words on its own pages. The controller should regenerate
once, after the merge (GOLDEN_WRITE=1).

## Test counts (this branch)
Full web unit run: 6324 passed, 5 failed, 1 skipped (group-tabs failed
only on a 5 s timeout under load and passes alone). The other four are
crm-removal (a file in packages/api/tests) and ui-conformance (payrun
RunBar and a generated report), none in this module.

## Decisions taken
1. One new account (2420) rather than reusing an unrelated liability.
2. Journals use source "sales" (the ledger's source union is untouched).
3. Revenue is booked only for complete service months, and only for an
   invoice a person has signed off in Sales whose net equals the bill.
4. A downgrade credit is carried and used on the next invoice (Sales has
   no credit note for a live invoice); an upgrade bills the difference.
5. A pause shifts the next cycle and the end of the term by its length.
6. Billing runs are not taken back; void the draft in Sales.
7. Customers: Sales customer when Sales is on, else a typed name; a
   missing Sales customer is created by name when a draft is made.
8. No packages/contract schema for templates; validateTemplate in the
   module is the schema check.
9. No competitor code or text used; the owner's own ERP was not present.

## Reviewer findings fixed
Resume date maths, cycle-change proration, invoice net mismatch, locked
month skipping, invalid dates, effect retrying old bills.

## What remains
- The removal kit has no group for `subscriptions` yet (it should go with
  the sales group; its files are the folder, the adapter and the one line
  in ledger/books.ts).
- The 2420 tie-out block sums this module's own journals; the unit test
  proves it equals the ledger's 2420 balance.
- ui-conformance and crm-removal unit tests fail on files outside this
  module (payrun/RunBar.tsx; packages/api/tests/wfh-settings.test.ts).
- No advisor tool existed in this session; an independent reviewer agent
  stood in before and after the build.
