# Visual v2 roll-out: books and hiring (1 Dec 2026)

Branch `claude/v2-books-hiring`, cut from `claude/visual-v2-foundation`.
No pull request. Nothing deployed. Haiku sub-agents at medium effort
restyled the pages below in parallel; the controller reviewed the
results and ran the gates.

## Pages done (composed into kit cards; strings unchanged)

| Page | Route | Files | State |
| --- | --- | --- | --- |
| Journals | `#/ledger/journals` | `ledger/JournalsPage.tsx` | Panels are kit cards with headers; status words are StatusChip. Figure, table and actions still from the shared `ReportPage`. |
| Periods and close | `#/ledger/periods` | `ledger/PeriodsPage.tsx`, `ledger/periods.module.css` | Month locks and decisions are cards; statuses are StatusChip. No summary figure on the page. |
| Recurring journals | `#/books/recurring` | `books/recurring/Page.tsx`, `recurring-page.module.css` | One card; template rows 44 px; StatusChip per template. |
| Month-end close | `#/books/close` | `books/close/Page.tsx`, `close-page.module.css` | Month list, step checklist, carry (3 StatTiles), ask, history as cards. |
| VAT return and corporate tax workings | `#/taxreturns/vat`, `#/taxreturns/ct` | `taxreturns/VatPage.tsx`, `CtPage.tsx`, `VatParts.tsx`, `CtParts.tsx`, `tax-pages.module.css` | Summary as four StatTiles each; tables in a card with sticky header; chips as StatusChip. |
| Bank feeds | `#/ledger/feed` | `bankfeed/FeedPage.tsx`, `feed-page.module.css` | Each feed is a card; five figures as StatTiles. |
| Recruiting hub | `#/people/recruiting` | `recruiting/Hub.tsx`, `hiring-pages.module.css` | Four StatTiles; Waiting and Open positions as cards; Avatar 32 rows. |
| Pipeline board | `#/people/recruiting/board` | `recruiting/Board.tsx` | Stage columns as tinted cards; drag and keyboard handlers unchanged. |
| Inbox (to do, notices) | `#/home/tasks` and notices | `home/inbox/TaskList.tsx`, `NoticeList.tsx`, `Notifications.tsx`, `InboxPages.tsx`, `inbox-pages.module.css` | Cards with SectionHeader; rows 44 px; Avatar 32; StatusChip. |

## Pages NOT done, and why

- **Hiring requests** (`#/people/hiring/requests`): reverted to the
  original. The page is built on the shared `FilterList` template,
  which owns search, filter segments, row links, J/K row keys and the
  sticky header. A restyle dropped those behaviours, so the attempt was
  reverted (commit "Hiring requests: revert"). Needs the shared
  `FilterList` restyled, which is outside this area.
- **Hiring budget** (`#/people/hiring/budget`): not started (650 lines,
  uses `FilterList` and `RecordTabs`; same shared-template blocker).
- **Trial balance** (`#/ledger/trial`): not started; uses the shared
  `ReportPage`.
- **Posting matrix, chart of accounts, account page, expense accounts**
  (`#/ledger/matrix`, `#/ledger/accounts`, `#/ledger/expense-map`):
  not started.
- **Statements** (`#/books/statements`), **e-invoice import**
  (`#/books/import`), **supplier extras** (`#/books/payables`),
  **books integrity** (`#/books/integrity`), **export** (`#/ledger/export`):
  not started.
- **Journal detail and new journal** (`#/ledger/journals/<id>`,
  `#/ledger/journals/new`): not started.
- **Recruiting interviews, offers, reports, referrals, postings,
  talent pool** (`#/people/recruiting/...`): not started.
- **Hiring requests** shares the blocker above; **Job postings** and
  **pool and alumni** not started.
- **Inbox page list bodies** (`TasksPage`, `NoticesPage`): row bodies
  come from the shared `FilterList` and `RecordTabs`, so their rows are
  not cards.
- **Tab bars and grid**: `Inbox.tsx` uses an auto-fit grid (not 12
  columns); the shared tab bars are outside this area.
- **Shot proof**: only the journals page has before and after shots
  (`docs/design/visual-v2/shots/v2-books-hiring/`: desktop light EN,
  dark EN, Arabic, phone). No before/after shots for the other pages.
  Shot script: `docs/design/visual-v2/shoot-books.mjs`.

## Kit gaps (worked around; composed from existing parts)

- `StatTile` has no action slot (bank feed put Explain in `sub`).
- `StatTile` is always an elevated card, so cards nest inside cards
  where it sits in a section card (bank feed, tax pages). Needs a
  `flat` variant.
- `StatTile` has no `variant` prop (close page restyled its tiles by a
  className override).
- `StatTile` renders spans, not `dl`/`dt`/`dd`. The tax summaries lose
  their definition-list semantics. Accessibility regression to fix in
  the kit.
- `Timeline` is not used: the close page history embeds dates inside
  sentences, and splitting them would change wording.
- No chart kit use (no charts on these pages).

## Gates (run on the final state, commit after close fix)

- `pnpm lines`: passes ("line length ok (max 80)").
- `pnpm -r typecheck`: passes (exit 0, all workspaces).
- Full web unit suite, `apps/web` `npx vitest run tests/unit`:
  592 of 592 files passed; 7171 tests passed, 1 skipped, 0 failed.
- `pnpm ui:conformance`: exit 0 (the ratchet test is in the unit suite
  and passes).
- Golden walk (`e2e/golden-text.spec.ts`, desktop): FAILED for hr and
  gm. Golden files were not edited, and no allow entries were added.
  Lines, from the run:
  - ADDED (both roles): `Work` and `Z` (10 each, shown in the run, the
    list was cut at 20 lines per side). These come from the rail group
    label and company monogram that the foundation branch added to the
    shell, not from this area.
  - REMOVED (both roles): `[aria-label] Live bank feed`, `[aria-label]
    Months`, `[aria-label] Recurring journals`, `[aria-label] Demo
    opening journals`, `[aria-label] Posted before the demo`,
    `[aria-label] What posts next`, `[aria-label] Month locks`,
    `[aria-label] What was decided`. These are accessible names that
    moved from `aria-label` to `aria-labelledby` on the same visible
    title; the title text is unchanged on screen.
  - REMOVED (both roles): `Being prepared Not complete yet`. The
    tax-return stage and the "not complete" word were one text line; they
    are now two chips in one row. Same words, order within the page kept.
  - The golden regeneration is for the controller (with the foundation
    branch's rail lines, the page lines above and figure proof).
- Leak-bank-hidden and books e2e shards: see the report message for the
  run result (appended below when the run finished).
- Nodead walk for this area: not run.
- Phone e2e shard for this area: not run.
- Arabic and dark shots for pages other than journals: not taken.

## Commits on this branch (newest last, in order)

Checkpoint commits "WIP", then the close and recurring typecheck fix,
then the hiring revert. The final commit on the branch is the one that
holds this file.
