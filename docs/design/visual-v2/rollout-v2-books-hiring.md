STATUS: NOT READY: the profile history row "Joined as ..." (3 people) is a
list item the dead-click check flags; its siblings are links, it is not.

- Commit: f4ddd5639 (branch claude/v2-books-hiring)
- Kit: 690b2c0 merged (informational, container, flat StatTile)
- typecheck (pnpm -r typecheck): exit 0
- pnpm lines: exit 0
- area unit tests (51 files matched by name): exit 0, 642 tests passed
- Dead-click, area only (desktop; filter ledger, taxreturns, talent-verify,
  people, postings, recruiting, journal, bankfeed; also matches leak-scan
  variants): 130 passed, 2 failed (3 people, one row each).
- Still failing: `#/people/emp-001`, `emp-002`, `emp-003`, the element is the
  history row "Joined as ..." (a list item). Decision needed: make it a
  row link to the person's employment record (stretched-link pattern), or
  mark its list as information only. It sits in the profile's history, which
  the profile session owns.
- Changes in this round: `container` on Contact and Employment sections,
  `informational` on Documents and Job and grade, `informational` on the
  periods history card, the VAT and CT warnings cards, the recruiting hub
  empty states, the referrals empty state and the recruiting report figures,
  flat StatTile on the VAT and CT summaries. Profile.tsx was edited, which
  the profile session may need to reconcile.

# Visual v2 roll-out: books and hiring (1 Dec 2026)

Branch `claude/v2-books-hiring` (merged with `claude/visual-v2-foundation`
at c7f993837). No pull request. Nothing deployed. Haiku sub-agents
(medium effort) restyled the pages below on disjoint files; the
controller reviewed each report and fixed the defects found.

Status: PARTIAL. Most of the area is composed into kit cards. Three
kit gaps block the dead-click gate (below); the trial balance and
chart pages are blocked by the shared ReportPage; the FilterList pages
belong to the templates session.

## Pages done (composed into kit cards; strings unchanged)

| Page | Route | Files |
| --- | --- | --- |
| Journals | `#/ledger/journals` | `ledger/JournalsPage.tsx` |
| Journal detail and new journal | `#/ledger/journals/<id>`, `/new` | `ledger/JournalPage.tsx`, `ledger/NewJournal.tsx`, `ledger/journal-pages.module.css` |
| Periods and close | `#/ledger/periods` | `ledger/PeriodsPage.tsx`, `periods.module.css` |
| Posting matrix | `#/ledger/matrix` | `ledger/MatrixPage.tsx`, `ledger/matrix-pages.module.css` |
| Expense accounts | `#/ledger/expense-map` | `ledger/ExpenseMapPage.tsx` |
| Export | `#/ledger/export` | `gexport/ExportPage.tsx`, `gexport/export-page.module.css` |
| Recurring journals | `#/books/recurring` | `books/recurring/Page.tsx`, `recurring-page.module.css` |
| Month-end close | `#/books/close` | `books/close/Page.tsx`, `close-page.module.css` |
| Statements | `#/books/statements` | `books/statements/Statements.tsx` |
| Books integrity | `#/books/integrity` | `books/integrity/Page.tsx`, `integrity-page.module.css` |
| E-invoice import | `#/books/import` | `books/einvoice/Page.tsx`, `Result.tsx`, `einvoice-page.module.css` |
| Supplier extras (payables) | `#/books/payables` | `books/payx/*.tsx`, `payx-pages.module.css` |
| VAT return | `#/taxreturns/vat` | `taxreturns/VatPage.tsx`, `VatParts.tsx`, `tax-pages.module.css` |
| Corporate tax workings | `#/taxreturns/ct` | `taxreturns/CtPage.tsx`, `CtParts.tsx` |
| Bank feeds | `#/ledger/feed` | `bankfeed/FeedPage.tsx`, `feed-page.module.css` |
| Recruiting hub | `#/people/recruiting` | `recruiting/Hub.tsx`, `hiring-pages.module.css` |
| Pipeline board | `#/people/recruiting/board` | `recruiting/Board.tsx` |
| Recruiting reports and referrals | `#/people/recruiting/reports`, `/referrals` | `recruiting/Reports.tsx`, `recruiting/Pool.tsx`, `reports-pool.module.css` |
| Talent pool and alumni | `#/postings/pool-match` | `postings/PoolMatch.tsx` |
| Job postings | `#/people/recruiting/postings` | `postings/Postings.tsx`, `postings-pages.module.css` |
| Inbox: to do and notices | `#/home/tasks` | `home/inbox/*.tsx`, `inbox-pages.module.css` |

## Pages NOT done, and why

- **Trial balance** (`#/ledger/trial`) and **chart of accounts**
  (`#/ledger/accounts`): every block renders inside the shared
  `ReportPage` (table region, figure, note). The only wrapping slot is
  `chart`, and a titled Card there would duplicate visible text. Needs a
  Card-aware hook in ReportPage (templates session).
- **Hiring requests** (`#/people/hiring/requests`), **hiring budget**
  (`#/people/hiring/budget`), **recruiting requisitions, interviews,
  offers** (`#/people/recruiting/requisitions|interviews|offers`), **the
  people-side referrals list**, **inbox list bodies**: built on the shared
  `FilterList` / `RecordTabs`. Left to the templates session. The hiring
  requests page was reverted to its original once because a restyle
  dropped search, J/K keys and the sticky header.

## Kit gaps (not closed in this branch)

1. **Dead-click gate, kit cards (resolved for this area).** The kit now
   has `informational` (data-static), `container` and flat `StatTile`, merged
   at 690b2c0. Used on this area's information-only cards and tiles.
   Historical note: the original problem was `e2e/no-dead-clicks.spec.ts` treats
   any element with a `_card_` or `_tile_` class, with text, no live
   control inside, and a same-tag sibling as a pressable tile. Every
   kit `Card` matches, so non-link cards in a row are flagged. The gate's
   own documented marker for information-only boxes is `data-static`,
   which `Card` cannot take. Needs the kit to pass a static marker
   through. Affected: VAT stat tiles and warnings card, periods "What was
   decided" (empty state), recruiting hub empty states, recruiting reports
   figures, recruiting referrals empty state.
2. **Flat non-interactive StatTile and dl/dt/dd.** Not yet on the
   foundation branch (checked at c7f993837: only `ariaLabel` and
   `labelledBy` landed). Tax summaries still render spans, so their
   definition-list semantics are lost.
3. **Header action slot.** `SectionHeader` already has `action`; used.

Information-only sections now use the `informational` prop. The bank
feed log keeps its original `data-static` wrapper (it existed before).
- Periods history card: changed `article` back to `section`; the
  workaround was reverted at the controller's request.

## Gate results (final state of this branch)

- `pnpm lines`: passes.
- `pnpm -r typecheck`: passes (exit 0, all workspaces).
- Full web unit suite (`apps/web`, `npx vitest run tests/unit`):
  593 of 593 files passed; 7176 tests passed, 1 skipped, 0 failed.
- `pnpm ui:conformance`: exit 0.
- Golden walk (`e2e/golden-text.spec.ts`, desktop) for hr and gm:
  - REMOVED lines: 0 for hr and 0 for gm.
  - ADDED lines (both roles, 10 `Work` and 10 `Z`): the rail group label
    and company monogram that the foundation branch added to the shell.
    They are not from this area. Golden files were not edited; no allow
    entries were added. The walk still fails on these added lines alone.
- Leak-bank-hidden: PASSED, 14 of 14.
- Ledger shard: PASSED, 31 passed, 5 skipped, 0 failed.
- People shard (desktop and phone): 274 passed, 71 skipped, 13 failed.
  The same 13 phone specs fail on the untouched foundation build (run
  against it). They predate this branch. Not fixed here.
- Nodead-clicks, area only (filter: ledger, taxreturns, talent-verify,
  people, postings, recruiting, journal, bankfeed; the filter also matched
  the leak-scan variants), at head 6c2cd39d7: 120 passed, 12 failed. All 12
  failures are on `#/people/emp-001|002|003` (the profile page, another
  session's). No failure on this area's pages. Earlier rounds: 98/34 at
  2009a9951, 108/24 at 1221b67a4.
- Phone e2e for this area's own specs: not run separately (the people and
  ledger shards above include phone results).
- Shots: before and after, desktop light EN and phone light EN, for the
  restyled pages (`docs/design/visual-v2/shots/v2-books-hiring/`). Journals
  also has dark EN and light AR. All under 300 KB. Script:
  `docs/design/visual-v2/shoot-books.mjs`. Not taken for pages restyled
  after the last shoot run.

## Sub-agent conduct

- The e-invoice sub-agent attempted a `create_session` call, which was
  denied and had no effect. No other sub-agent did anything outside its
  file set.
