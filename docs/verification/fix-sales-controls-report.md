STATUS: DONE

# Sales controls fix report (claude/fix-sales-controls)

Base: fbbe732e (claude/integration-final). Source: the independent review
of the sales module (docs/verification/review-c.md on claude/review-c).
Commits, in order: 42acb6bc, 4239e9bf, e3c139a6, d043b2d1.

## 1. Credit notes need a second person: CONFIRMED (review H4, pre-existing)

Was: `sal-inv-void` posted the credit note at once on one person's action
(reduceMoney.ts:38-55); `sal-void-undo` let that person delete it.

Now:
- Raising (`sal-inv-void`) only records a waiting credit note; nothing posts
  (reduceMoney.ts `raise`). The invoice shows "Credit note waiting for
  sign-off" (`shown` = "cn-waiting") and keeps its owed amount.
- `sal-cn-decide` (new action): a second person with the sign-off seat
  (`maySign`, the same seats as invoice sign-off) signs off, which numbers
  the credit note and posts it, or declines with a reason, which posts
  nothing. The raiser cannot decide (reduceMoney.ts `decideCredit`).
- `sal-void-undo`: the raiser may take back a waiting or declined request.
  A posted credit note is refused; after sign-off a correction is a new
  document.
- Receipts are refused against an invoice while its credit note waits
  (rules.ts `whyNotAllocs`, world.ts `openOf`). A declined one is open again.
- Waiting credit notes appear in the to-do, the bell, the nav count and the
  overview tile for the signer only (work.ts `waitingCredits`).
- Audit lines: `sales.credit-note-raised`, `sales.credit-note-signed-off`,
  `sales.credit-note-declined`, `sales.credit-note-undone`.
- Stock reverses only on sign-off (wiring/stock-sales.adapter.ts REACT now
  lists `sal-cn-decide`).

Files: sales/model.ts (VoidState, VoidInfo fields, pendingVoid, cn-waiting),
reduceMoney.ts, state.ts (action, SALES_TYPES, seat passed), world.ts,
postings.ts (journal taken from the sign-off), rules.ts, work.ts, areas.ts,
SalesView.tsx, InvoiceActs.tsx, audit.ts, kernel.expect.ts,
wiring/stock-sales.adapter.ts, words-en2.ts, words-ar2.ts.

Tests: sales-rules.test.ts (raise, raiser cannot sign off, decline keeps
the invoice, take-back, receipts blocked while waiting, posted credit note
not undone); sales-reflect.test.ts (walk now includes the sign-off; audit
count 8 to 9; to-do for the signer only); wiring-stock-sales.test.ts (stock
returns on sign-off, not on raise).

Seeded items touched: SEED_VOIDS "inv-s4" / CN-0001 is seeded as signed off
(raised by the maker, signed off by the checker). Its journal keeps the same
date, amount and "by" (the checker), so no default figure moves.
Default-page text that changes: "inv.voidNote" (EN and AR), the note in the
void section of an unpaid issued invoice (seeded INV-0002's page). It now
says a second person signs the credit note off. No golden file contains it.
New strings only appear in new states.

## 2. Allocated receipt reversed, not deleted: CONFIRMED (review H3)

Was: `sal-rcpt-undo` removed the receipt from state, and its journal went
with it (reduceMoney.ts:80-84 before the change).

Now: a receipt that posted is marked reversed (`receipt.reversal`), and a
reversing journal `auto:sales:rcptrev:<id>` (Dr 1310, Cr the cash account)
is dated on the day the clerk gives. The original stays in the books and
the list, shown "Reversed". The invoice owes again from that day
(world.ts `received`; aging.ts `receivedBy` takes the reversal back on its
own date). Ageing equals the 1310 control. A receipt holding nothing never
posted and is still removed. Integer fils throughout; every posting's
debits equal credits (test).

Files: model.ts (Reversal, Receipt.reversal), seed.ts, reduceMoney.ts,
state.ts (undo carries date and on), postings.ts, world.ts, aging.ts
(StmtKind "reversal"), audit.ts (`sales.receipt-reversed`), Receipts.tsx,
CustomerStatement.tsx, words-en2.ts, words-ar2.ts.

Tests: sales-rules.test.ts (reversal reopens the invoice; dated no earlier
than the receipt, once only; posting Dr 1310 / Cr cash, balanced, ageing
back to the total; unposted receipt removed); sales-reflect.test.ts (journals
kept plus reversing journal, trial balance balances); books-opening.test.ts
(fixture gains `reversal: null`).

Seeded items touched: none. Neither seeded receipt is reversed; seeded
receipts gain `reversal: null`.

## 3. VAT errors must not be swallowed: CONFIRMED (review MEDIUM)

Was: `lineVats` had `catch { return {} }` (vat.ts:42-43), so every line's VAT
was 0 and the invoice could post with no output VAT.

Now: the engine's own `EngineError` becomes `ok: false` (vat.ts
`lineVatsOf`); other errors are rethrown. Totals carry `vatOk`. Save, send,
and sign-off refuse with "doc.errVat" (rules.ts `whyNotDoc` returns "vat";
reduceDocs.ts `decide` re-checks at sign-off). The totals panel shows the
message (DocTotals.tsx). Nothing posts.

Tests: sales-rules.test.ts "VAT that cannot be worked out stops the
document" (3 tests, using 1990-01-01, which no rule pack covers).

Default-page text: none. New words "doc.errVat" (EN, AR).

## 4. Ageing of a credit note: NOT REPRODUCED on this checkout

aging.ts has no credit-note row. A credit note only removes its invoice
from the ageing on the credit note's date (`void.date <= asOf`); until then
the invoice stays in its own overdue bucket. Nothing is placed in "current".
The review's line (sales/aging.ts:79, the register's credit note) is in the
unmerged register branch (taxreturns/sales-register.ts), not on this
branch. Left as is, with regression tests added:
sales-rules.test.ts "a credit note in the ageing" (2 tests): a waiting
credit note leaves the invoice in its bucket, a signed-off one takes it out,
current is never negative; ageing equals the 1310 control through a receipt,
its reversal and a signed-off credit note.

## Receipts in: no second person added (as the brief says).

## Gates (exit codes)

- `pnpm install --frozen-lockfile`: 0
- `pnpm -r typecheck`: 0 (log /tmp/tc.log)
- `rm -rf apps/web/e2e-progress; pnpm lines`: rm 0, lines 0
- vitest, 31 files (sales*, ledger*, books*, taxreturns*, wiring-stock-sales,
  wiring-crm-sales, audit-coverage, kernel-registry, module-state,
  support-role-sweep, module-boundary): 31 passed, 411 tests, exit 0
- e2e (preview server on E2E_PORT 4290, workers 1, trace off), desktop and
  phone: payables (includes sales.spec.ts) 0 and 0; crm 0 and 0; ledger 0
  and 0. Skips are existing desktop-only / phone-only markers.
- The golden shard was NOT run. e2e/golden was not edited.

## Not done / for the controller

- Golden walk not run; the default walk's only text change is inv.voidNote
  (see 1). Figures: no seeded item changes state, and the unit tests that pin
  the headline ledger and receivables figures pass.
- Arabic strings are marked for native review (words-ar.ts, words-ar2.ts).
- Hide amounts: new screens show amounts only through the existing Amt
  component; the waiting-credit text carries no amount (test checks LEAK).
- No pull request, no deploy.
