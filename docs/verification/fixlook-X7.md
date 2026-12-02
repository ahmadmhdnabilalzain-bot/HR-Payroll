STATUS: NOT DONE: two faults are caused in shared ui/ files I may not edit (fleet fines avatar overlap; code squeeze in the ReportPage table on assets/report); several minor rows are not taken

Look fixer X7. Branch `claude/fixlook-x7` from `origin/claude/design-joined-c`.
Sections: purchase ledger setup pos fleet stock hirecost books pterms billing it einvoice taxreturns helpdesk sales assets.

## Method

- Scout reports read: L1 to L9 (`docs/verification/look/L<i>/L<i>.md` on `origin/claude/look-L<i>`).
- Every row for my sections was checked live on the preview build (`node scripts/e2e-shard.mjs serve`, port 4871), seat `hr` unless the page needs another (`gm` for sales/aging and setup pages it did not open for hr).
- Measurement at 390 px: a text box cut by the viewport or by a non-scrolling ancestor, a sideways page scroll, and a word broken between letters (not at a hyphen). A table that scrolls inside its own box with a reachable scroll region is treated as "not a fault: scrolls in its box", as the brief says.
- Each fix was reopened at 390 and 1440 and looked at (screenshots kept outside the repo, not committed).

## Rows

| Page | Width | Scout's words | Verdict | File changed |
|---|---|---|---|---|
| #/ledger/accounts | 390 | rows run past the right edge, text cut (known) | Not a fault: the table scrolls inside its own box (`ReportPage` table in a `tableScroll`, overflow auto). Measured: no cut text outside a scroll region. Cause of the cut look is the shared `ui/templates` table, not taken. | none |
| #/billing | 390 | project rows collide, "over budget109.5 h" (known) | FIXED. The budget line was a no-wrap figure in a 1fr column; it now wraps and takes the full row on a phone. Checked at 390 after the fix. | `billing/Overview.tsx`, `billing/billing.module.css` |
| #/pterms | 390 | values break mid-word, "Neare st", "UAE accou nts" (known) | FIXED. Values stack under their labels on a phone and break only between words. Checked at 390. | `peopleterms/pterms.module.css` |
| #/ledger/expense-map | 390 | account map and claims tables run past the card, columns clipped | FIXED. The phone table keeps a 36 rem width and scrolls in its own wrapper; it had been squeezed by `display: block`. Codes such as CLM-S1 may still wrap at the hyphen (measured, not fixed further). | `ledger/ledger.module.css` |
| #/ledger/expense-map | 1440 | "Book to the ledger" button over the date of the second row | Not fixed (minor). Not reproduced in the measurement; the button placement is in the page's own row markup, not taken for lack of time. | none |
| #/ledger/matrix | 390 | posting table runs past the card, "pay-r" and "salar" cut | FIXED. The table is in its own scroll box (no sideways page scroll; measured sw=390). Rule ids may still wrap at their hyphens (measured, not fixed further). | `ledger/MatrixPage.tsx`, `ledger/ledger.module.css` |
| #/fleet/report | 390 | "Reports to download" labels one letter per line | FIXED. Name sits above its download on a phone; the name wraps between words only. | `fleet/Fleet.module.css` |
| #/fleet/fines | 1440 | plate badges overlap the first lines of the fine titles | NOT FIXED. Cause is the `avatar` slot of the shared `ui/templates/FilterList.tsx`, which this session may not edit. Reported. | none |
| #/pos/shifts | 1440 | denomination labels run into their input boxes | FIXED. Denomination track widened and the label column gets its own gap. Checked at 1440 and 390. | `pos/pos.module.css` |
| #/pos/till | 1440 and 390 | same denomination collision as #/pos/shifts | FIXED (same component, `pos/Bits.tsx`). Checked at 390 and 1440. | `pos/pos.module.css` |
| #/pos/products, #/pos/shifts, #/pos/returns, #/pos/sales, #/purchase/* | 1440, 390 | duplicated navigation: two tab rows with the same sections | NOT FIXED (minor). The top row is the shell's section tabs (`shell/`, not taken); the second row is the page's own pill nav. Removing one changes navigation, so reported rather than changed. | none |
| #/purchase/settings | 1440 | "Rule for every other cost centre" in a browser fieldset in a card (box in box) | FIXED. The fieldset had no class (`pc.rule` was undefined), so the browser box showed. It now has a plain rule style; the one remaining box is the page's flat card. | `purchase/SettingsPage.tsx`, `purchase/purchase-po.module.css` |
| #/purchase/commitments | 390 | order rows run off the right edge | Not a fault: the `ReportPage` table scrolls inside its box (measured). | none |
| #/purchase/performance | 390 | supplier table clipped, "Price difference" cut | Not a fault: the table scrolls inside its box (measured cut=0, broken=0). | none |
| #/purchase/receipts | 1440, 390 | native browser selects (Order, Supplier) | Not fixed (minor). Native selects come from the shared select control, not taken. | none |
| #/books/payables | 1440 | tabs: active tab a filled green button, others plain underlined text | FIXED. Tabs use the underlined books tab style (same as the statements tabs). Checked at 1440. | `books/payx/Page.tsx`, `books/payx/payx-pages.module.css` |
| #/books/statements | 390 | each trial balance row runs off the right edge, no scroll cue | Not a fault: the table is inside a scrolling box (`tableScroll`, overflow auto, 358 px); cut text is reachable by scroll. The missing cue is in the shared template, not taken. | none |
| #/books/recurring | 1440 | empty boxes nested in each journal row | Not fixed (minor). Cause in the page's own card markup; not taken for lack of time. | none |
| #/books/integrity, #/billing/drafts, #/assets/report | 1440 | title under the top bar in full-page shot | Not a fault: the scout marked these unverified; the viewport shot shows the title clear. | none |
| #/einvoice | 390 | tables spill out of cards, Passed and Failing columns lost | Not a fault: tables scroll inside their boxes (measured cut=0). | none |
| #/taxreturns/vat | 390 | box table squeezed, labels 4-5 lines, VAT column clipped | FIXED. The table keeps its width and scrolls in its wrapper; only hyphen breaks remain ("standard-" / "rated"). | `taxreturns/tax-pages.module.css` |
| #/taxreturns/ct | 390 | line column narrow | Not reproduced (measured cut=0, broken=0). | none |
| #/it/report | 390 | by-type table cut, Turnaround and Target hidden | FIXED. The phone table keeps a 36 rem width and scrolls in its box. | `it/it-report.module.css` |
| #/helpdesk/setup | 390 | queues table cut, Assignment and Edit hidden | Not a fault: the table scrolls inside its box (measured cut=0). | none |
| #/sales/aging | 390 | rows run off the right edge, 31-60 and Total cut | Not a fault: the table scrolls inside its box (measured cut=0). | none |
| #/setup/erp/gl | 390 | posting preview runs off the right edge | Not a fault: scrolls inside its box (measured cut=0). | none |
| #/setup/migration/parallel | 390 | comparison table, Difference / Result / Likely-cause clipped | Not a fault: scrolls inside its box (measured cut=0). | none |
| #/setup/rule-change | 390 | Before/After table cut | Not a fault: scrolls inside its box (measured cut=0). | none |
| #/stock/variances | 390 | count rows run past the card | Not a fault: scrolls inside its box (measured cut=0). | none |
| #/stock/by-place | 390 | location rows cut at the right | Not a fault: scrolls inside its box (measured cut=0). | none |
| #/stock/receipts | 390 | goods-received names one word per line | Not reproduced as mid-word breaks (measured broken=0); the one-word-per-line look not changed. | none |
| #/setup/structure/checklists | 390 | steps and values on a separate line under each name | Not fixed (minor). Layout of the page's own table; not taken for lack of time. | none |
| #/assets/report | 390 | right-hand figures cut; FA-0001 breaks mid-number | PARTLY. Figures scroll in the box (not a fault). FA codes still break inside the shared `ReportPage` table cells (`ui/templates/templates.module.css` `.table` at phone width). Cause is in `ui/`; reported, not taken. | none |
| #/assets/register | 390 | asset ids break mid-number (FA-000 then 1) | FIXED. The tag is one unbreakable piece; the row wraps between words. | `assets/assets.module.css` |
| #/hirecost, #/hirecost/report | 390 | table runs past its card, Explain / Not comp cut | Not a fault: the table scrolls inside its box (measured cut=0). | none |
| #/hirecost/retention | 1440, 390 | plain text tabs with an underline (old look) | Not fixed (minor). The tabs are the page's own markup; not taken for lack of time. | none |
| #/setup/privacy/register | 1440 (ar) | English descriptions inside the Arabic page | Not a look fault: visible wording is content, and the brief forbids changing text. Reported for translation. | none |
| #/fleet/mine, #/billing/mine, #/purchase/receipts | 1440, 390 | native selects | Not fixed (minor): shared select control, not taken. | none |

## Checks (exit codes, run in the foreground)

| Check | Command | Exit |
|---|---|---|
| Typecheck (after all edits) | `pnpm -r typecheck` | 0 |
| Line length | `pnpm lines` | 0 |
| Unit: billing, pterms, ledger, books payables, purchase, assets renders (10 files, 151 tests) | `npx vitest run <files>` in apps/web | 0 |
| Unit: pos, fleet, taxreturns, books statements, kernel registry, module boundary, chart drift, group tabs, item page (10 files, 177 tests) | same | 0 |
| Unit: ui conformance, rtl css, tokens (3 files, 69 tests) | same | 0 |
| Unit: ledger render, chart drift, pos till (3 files, 48 tests), after the matrix change | same | 0 |

Not run: the whole web suite, the link walk, the golden shard, e2e specs (brief: not required for this fixer).

## Shared-file causes (not taken)

- `ui/templates/ReportPage.tsx` and `ui/templates/templates.module.css`: the table cells of a `ReportPage` squeeze at phone width (AA codes break inside cells on the assets report). Fix belongs in the shared template.
- `ui/templates/FilterList.tsx`: the `avatar` slot overlaps the first line of the name in the fleet fines list at 1440.
- `shell/`: the top section tab row duplicates the page pill nav on pos and purchase pages.
- `ui/` native select controls (purchase receipts, billing mine, fleet mine, labour rules exit).

## Files changed

- apps/web/src/assets/assets.module.css
- apps/web/src/billing/Overview.tsx
- apps/web/src/billing/billing.module.css
- apps/web/src/books/payx/Page.tsx
- apps/web/src/books/payx/payx-pages.module.css
- apps/web/src/fleet/Fleet.module.css
- apps/web/src/it/it-report.module.css
- apps/web/src/ledger/MatrixPage.tsx
- apps/web/src/ledger/ledger.module.css
- apps/web/src/peopleterms/pterms.module.css
- apps/web/src/pos/pos.module.css
- apps/web/src/purchase/SettingsPage.tsx
- apps/web/src/purchase/purchase-po.module.css
- apps/web/src/taxreturns/tax-pages.module.css

No test, golden file, allow-list, baseline or permission was changed. No figure, link, guard or text was changed. No sub-agents, no send_message, no pull request, no deploy.
