# Mail merge and letter template library (gap 36), 30 Nov 2026

## Built
- Kernel module `apps/web/src/mailmerge/` (section `mailmerge`, one slice,
  one audit def). It composes the existing request store: each merged
  letter is an ordinary request (`ask-new`), so the signing chain, the
  letters list, the sign-off and the PDF are the existing ones. No existing
  letter, signing or e-sign file was edited.
- Pure engine `engine.ts`: `{{field}}` markers, `\{{` escape, repeated
  fields, missing and unknown fields (marked and listed, never blank),
  output is text parts (escape by construction, no HTML anywhere),
  Arabic and right-to-left values wrapped in Unicode isolates, direction
  overrides stripped from values.
- Fields from the people data (`fields.ts`): name, first name, number,
  nationality, email, job title, department, line manager, grade, branch,
  start date, probation end, letter date, company, plus ONE pay field
  (monthly salary) known only to HR and the General manager. A letter never
  stores the figure: generation writes the `{salary}` placeholder the
  existing letter view draws with Money, so Hide amounts masks it later;
  the preview masks it while Hide amounts is on.
- Library (`library.ts`): eight fictional samples in six categories
  (offer, contract change, warning, certificate, onboarding, general),
  English and Arabic, each card showing the signing chain (numbered
  roles from the Who-signs table as HR has it now) and "Sample wording,
  check with your lawyer." Clone a sample or an existing request template
  into HR's own templates (old `{employee name}` converts to fields).
- Editor with field picker and per-person preview; bulk generation page
  (choose people, live "Ready" or reason per person, make letters); batch
  record page with a reason per person who lacks a field, link to each
  letter; batch list.
- Owner rulings 10 and 11b: who signs is chosen per template from the
  Who-signs table (letters and hiring rows), never per person; the chain is
  frozen on each request when made.
- Audit: one line per template save, one per batch (counts and template
  name only, no person names), plus the request store's own "request sent"
  line per letter.

## Routes
`#/mailmerge` (library), `#/mailmerge/t/<id|new>` (editor),
`#/mailmerge/bulk/<id>`, `#/mailmerge/batches`, `#/mailmerge/batch/<id>`.
Nav areas `people.letter-library` and `people.letter-batches` (group
Requests, beside Letters). HR and the General manager only; other roles see
"Not available".

## Tests
- `tests/unit/mailmerge-engine.test.ts` (escapes, repeats, missing,
  unknown, HTML, Arabic, RTL isolates, legacy conversion).
- `tests/unit/mailmerge-bulk.test.ts` (fields, pay gating, plan, failures,
  batch run with audit counts, library, cloning).
- `tests/unit/kernel-registry.test.ts`: module registered in `ADDED`.
- `e2e/mail-merge.spec.ts` in the `people` shard: UNRUN (no Playwright
  allowed on this machine).

## Not done / notes
- The existing request-template editor (Setup) is untouched; the merge
  editor is its own page. Old `{purpose}` and `{addressee}` placeholders do
  not convert (they stay as text for the author to replace).
- Contract-change and warning samples reuse the closest existing signing
  row (two-step HR then GM); the table has no row named for them.
- `e2e:shard verify` reports two failures that exist without this change
  (waiting-count.spec.ts not in a shard; session-reminder.spec.ts in two
  shards).
- Arabic wording is authored by Claude (native review pending).

## Paste into LEDGER
Mail merge and e-signature template library (gap 36, 24cv): a kernel module
`mailmerge` adds `{{field}}` templates filled from people data (pay only
for HR and the General manager, written as the Money placeholder so Hide
amounts masks it), a per-person preview that marks and lists missing or
unknown fields, bulk generation into the request store (one request per
person, chain frozen from the Who-signs table, one audit line per batch and
per letter, a reason for each person who lacks a field), and a library of
eight fictional sample templates by category with each card's signing chain
and "Sample wording, check with your lawyer." Pure engine with unit tests;
e2e spec `mail-merge` in the people shard (unrun).
