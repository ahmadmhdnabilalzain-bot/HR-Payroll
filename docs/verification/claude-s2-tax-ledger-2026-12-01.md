# Corporate tax register tied to the ledger (s2-tax-ledger)

Branch `claude/s2-tax-ledger`. Round 2 head `5329bec` (code `ff3f0cc`).
Date: 1 December 2026. Fictional demo data only.

## Round 2 changes

1. **Sign-off gate takes the ledger's revenue.** The CT sign-off step carries
   the revenue to date (`CtView.revenue`, in fils). `ctReadyFor(t, asOf,
   revenue)` runs in the reducer and on the screen. A CT step without a
   revenue figure is refused. Tests: over the threshold the return is ready
   and the step is accepted; under it with prior periods open the step is
   refused; a CT step without revenue is refused.
2. **Bank book shows no provision.** With the expense account not in the
   book (mode S), the provision row, its amount and the account name are not
   built (`explain-ct.ts`). Test: `ct-bank-book.test.ts`; books mode is the
   control. The tax after relief row is the tax itself and still shows.
3. **8010 is a chart account used by a posted entry.** `accounts.ts` has
   8010 (books only), and `ct-ledger.test.ts` posts the provision journal
   `man:<seq>` with lines `["8010", "2020"]`. No test expectation was loosened
   against the base commit: the profit and threshold tests were rewritten to
   ledger amounts, and the threshold test now asserts `true`, the correct
   result. The allow-list drop of `8010` is the only allow-list change.
4. **Sales register kept beside the ledger tie.** Two rows: the register total
   to date (`ct.reg.title`, not posted to the ledger) and the difference to
   ledger income. Each has "Why this figure". The register does NOT agree with
   the ledger to the fils: it is 10,287,200.00 against ledger income of
   53,000.00 (difference 10,234,200.00). Posting the register would change the
   trial balance and sales figures, so the difference stays shown and not
   booked. Controller decision.
5. **PR-0001.** `ledger-export.spec.ts` reads the downloaded CSV and sums the
   PR-0001 debit lines to 938680.94 (93,868,094 fils). `demo-books.spec.ts`
   already checks journal PR-0001 shows 938,680.94 on its page. Both pass.
6. **Wording.** Searched the new and changed CT, provision and ledger wording
   for compliance, certification, acceptance and approval terms: none. Arabic
   blocks carry a NEEDS NATIVE REVIEW marker.

## Results (round 2)

| Check | Result |
| --- | --- |
| `pnpm lines` | ok (max 80); removed the generated `e2e-progress/dist-stamp.json` first |
| `tsc --noEmit` (apps/web) | clean |
| Web unit | 590 files, 7,147 passed, 1 skipped |
| Ledger shard (incl. ct-ledger, ledger-export) | 38 passed, 6 skipped (desktop-only Hide tests on phone) |
| Reports shard | 85 passed, 3 skipped |
| leak-bank-hidden | 14 of 14 |
| golden (hr, gm) | 2 failed, corporate tax page only (diff below). Goldens not edited |

Engine unit: last run in round 1, 119 files and 1,718 tests passed; no engine
code changed in round 2.

## Golden diff (round 2, both roles, corporate tax page)

Removed: 10,316,660.00; 375,000.00; 894,749.40; 9,941,660.00 and their AED
forms; "Fee income, sales register (net of VAT)" and its "How this is worked
out" line.

Added: "Corporate tax provision" (heading, shown in both books); "Source of the
figure"; the provision lede; "This company's books have no corporate tax
expense account, so no provision is proposed here."; "10,287,200.00" and "AED
10,287,200.00" (register); "10,234,200.00" and "AED 10,234,200.00"
(difference); "Sales register, to date (not posted to the ledger)" and its
"How this is worked out"; "Difference to the ledger's income" and its "How
this is worked out"; "29,460.00" and "AED 29,460.00" (ledger accounting profit
to date, also shown as taxable income and zero band).

Unexplained: the golden diff also lists "8010 Corporate tax expense" (hr and
gm). I could not reproduce that text on the CT page: a default load and all 17
"Why this figure" and "How this is worked out" drawers opened show no "8010" and
no provision row in the bank book. It needs a look at the golden walk for this
route before the golden is regenerated.

## Earlier notes still open

- The readiness gate now takes ledger revenue, and the known limitation from
  round 1 is removed.
- Display: fixed (round 2 item 2).
- The provision is posted once at the amount proposed; later profit changes
  need a further manual journal.
- The provision credits 2020 Accrued expenses (no corporate tax payable account
  in the chart).
- Arabic text: draft, NEEDS NATIVE REVIEW.
- `ledger-chart-drift.test.ts`: 8010 removed from `NOT_IN_DEMO` (now on the
  books chart).

## Parked: why and what is needed

Status: branch parked by the controller at 3720e90. Not merged.

Finding: the demo ledger holds 53,000.00 of income for the open tax period
(account 4010 Sales income, from the seeded invoices and the demo opening),
while the sales register (`apps/web/src/taxreturns/sales.ts`) holds
10,287,200.00 of net fee income to date. The register rows are not journals,
so the two never agree. Tying the corporate tax page to the ledger therefore
shows a 10,234,200.00 difference on screen, and the coherent register figure
is lost from the profit line.

Accounts involved: 4010 Sales income (income), the sales module's invoice and
receipt journals (sales postings in `apps/web/src/sales/postings.ts`: Dr 1310
receivables, Cr 4010 sales, Cr 2310 output VAT), the demo opening (series OB,
`salesOpening`), and 8010 / 2020 for the provision.

Needed (separate task, scheduled by the controller): post the sales register
into the ledger through the books journals, so each register row becomes a
journal with its own id. That changes the trial balance, the income statement,
the balance sheet, the VAT workings input and the financial reports.

Tests and golden that will need new expectations when sales post to the ledger
(known from this branch; the list is not exhaustive until the posting runs):

- `apps/web/tests/unit/taxreturns.test.ts`: the profit, taxable income and
  threshold tests (they use posted journals, so the figures stay, but any test
  reading a register total must move to the posted figure).
- `apps/web/tests/unit/ct-ledger.test.ts`: the sample period test (its
  journals are its own; re-check after posting).
- `apps/web/e2e/e2e golden`: `e2e/golden/hr.golden.txt` and `gm.golden.txt`,
  corporate tax page (the register rows and the difference row).
- `apps/web/e2e/demo-books.spec.ts`: trial balance and account figures (for
  example 32,375.00 on 5010 Salaries and the balance sheet totals).
- `apps/web/e2e/ledger-export.spec.ts`: CSV row counts and totals.
- `apps/web/e2e/ct-ledger.spec.ts`: no figure checks today; re-check the
  masked-register assertions.
- Reports shard and any test that counts income journals or the number of
  posted journals in the ledger.

Headline figures to re-prove after posting: net 933,730.94; gross 938,680.94;
file 908,430.94 with 25,300.00 held; leaver 191,702.27; PR-0001 journal
938,680.94. The sales register postings must not touch the pay run journal.
