# Books module: how the six folders fit (LEDGER 24dm, task 21)

One new module `books` (apps/web/src/books/), sector flag `sectors: ["sme"]`
so it is OFF for Zarqan Demo Bank (the default story, goldens, headline
figures) and ON for the sme tenants (najma, mirsal, elnilein). Section
`books`, routes `#/books/<folder>/...`. It reads the ledger only through
`useLedger()` (ledger/sources.ts) and writes ledger steps only through
`api.log(step)` (existing kinds: j-prepare, j-decide, reverse, period-ask,
period-decide). It never edits ledger/books.ts or ledger/derive.ts.

## Folders, owners, routes
| Folder | Item | Route |
|---|---|---|
| statements | FIN-006, FIN-024 statements | #/books/statements[/account/<code> or /supplier/<id>] |
| integrity | FIN-008 | #/books/integrity |
| close | FIN-009 | #/books/close[/<period>] |
| recurring | FIN-024 recurring journals | #/books/recurring[/new] |
| einvoice | FIN-007 | #/books/import |
| payx | FIN-025 | #/books/payables |
Pure arithmetic and rules go in packages/engine/src/books/<folder>.ts (a
stub exists; export names prefixed by the topic so nothing clashes; the
barrel books/index.ts is already wired), with unit tests in
packages/engine/tests or beside the existing engine tests. The web layer
sits on top. Unit tests for the web side: apps/web/tests/unit/books-<folder>*.test.ts.

## What each folder exports (the controller composes them)
`<folder>/events.ts`   `export type <Name>Event = ...` (replace the stub
  `never`): a union of objects with `kind: "<folder>-..."` (unique prefix).
  Events never carry seq, by, on (books/types.ts adds them).
`<folder>/rules.ts`    pure: `whyNot<Name>(log: readonly BooksEvent[],
  e: BooksDraftEvent): string | null` (null = allowed; the string is a
  stable code, with an English and Arabic word in words.ts). BooksDraftEvent
  = `Omit<BooksEvent, "seq">` (define it from books/types.ts: use
  `Extract<BooksEvent, {kind: ...}>` forms; the controller exports it).
`<folder>/audit.ts`    `export function <name>Audit(e, make, who):
  AuditAddition | null` like ledger/audit.ts: who did what, never an amount.
`<folder>/areas.ts`    `export const AREAS: readonly Area[]` ids
  `books.<folder>`, section "reports", group "finance", roles hr/gm,
  `noIt: true`, `route: { section: "books", rest: [...] }`, `blurb`,
  `keywords`. (Area `module` is not needed: the module's sector flag hides
  them.)
`<folder>/Page.tsx`    `export function <Name>Page(p: { rest: string[] })`
  the folder's routed page(s). Pages use the shared templates (ReportPage,
  Money, Loading...) like ledger/TrialPage.tsx.
`<folder>/words.ts`    en+ar pairs, a `useSay()` like ledger/words.ts, and a
  unit test that every key has both and placeholders agree (copy
  tests/unit/ledger-words test pattern if one exists).
`<folder>/postings.ts` (only if the folder posts journals) `export function
  <name>Postings(log, mode): OtherPosting[]` (shape in ledger/derive.ts;
  one journal per event, stable id `books:<kind>:<key>`, balanced lines);
  the controller wires it. Most folders post nothing: they prepare manual
  journals through the ledger's own j-prepare (second person signs).
`<folder>/useBooks`: read the books log and add a step with the shared hook
  `useBooks()` in books/api.ts (controller writes it):
  `{ api: LedgerApi, log: readonly BooksEvent[], add(step: BooksStep): void }`.
  Until it exists, code against that shape.

## Rules every folder obeys (SHARED HEADER of docs/BUILD-BRIEFS.md)
Lines at most 80 chars (`pnpm lines`); type tokens 12/13/15/17/22/28/56 px;
ink/paper/grey only; 44 px tap targets; no Date.now()/new Date() (use
api.today, the demo AS_OF); British spelling; Arabic for every string (never
the word "approved": sign off / book / decline); product name only via
src/brand.ts; no compliance, certification or authority-acceptance claim
(statements are "prepared from the ledger"; the e-invoice reader makes a
draft, with no accredited-provider claim); no prices; fictional data only.
IT sees no pay (the ledger's `maySee(state)` guard in ledger/LedgerView.tsx,
with the finance seat grants); Hide amounts masks every figure: render money
only with the Money component or the existing mask helpers and exports
(CSV/PDF) honour it. Every figure has an explain drawer (find the existing
pattern: grep for the explain-figures spec and the explain components); every
action writes an audit entry (the folder's audit.ts); no dead clicks (use
the shared RowLink/useRowLink patterns); motion fail-open (ui/safeAnimate).
The trial balance must always balance; closed periods refuse postings;
nothing posts twice for one event.
Money is bigint fils (LedgerFils) in pure code.

## Do not touch
ledger/books.ts, ledger/derive.ts (Finance A), tax and bank (Finance B),
any file outside your folder and your engine file, the nav registries, the
kernel-registry and module-state tests, e2e shard lists, books/module.ts,
books/state.ts, books/types.ts, books/api.ts (controller owns them).
Do not run `git commit`, `git push`, or `pnpm -r typecheck` (the controller
does); run only your own vitest files (`cd apps/web && npx vitest run
tests/unit/<file>`) and `npx tsc --noEmit -p apps/web` at most once, at the
end, filtering its output to your folder. Never more than one heavy process.
Report: files made, exported names, routes, tests (count, passing), and
anything the controller must wire or decide. Under 200 words.
