# PRO transaction, built (30 Nov 2026)

Branch `claude/build-pro-transaction`. Spec: LEDGER 24df.

## Built
- State `demo/pro-state.ts`: `days` on a quotation; `proFinance`,
  `proHandoffs`, `proPayments`, `proRenewed`; actions `pro-fin-decide`,
  `pro-fin-undecide`, `pro-handoff`, `pro-pay`, `pro-unpay`; closing takes
  `expiresOn` and is refused while `closeGaps` is not empty.
- `pro/money.ts` reads the money side (payable, batch, statement match,
  invoice match) from payables; `pro/handoff.ts` makes the supplier and
  the bill; `pro/words.ts` holds new EN and AR words.
- Screens: case page Finance tab, money track, dated history, close block;
  PRO portal days field, status lines, second link
  `#/pro/<token>-inv` (InvoicePortal); "PRO case <ref>" on Statement check.
- Payables: `reconcile` and `ledgerEvents` accept a second reference (a
  cheque number). Expiry feed overlays the new end date.
- Bell: HR and finance seats; audit line per action, no amounts.

## Tests
`tests/unit/pro-transaction.test.ts`, `pro-words.test.ts`, updated
`pro-desk`, `kernel-registry`; `e2e/pro-transaction.spec.ts` (shard
`requests`), `pro-share.spec.ts` updated (days; closing now waits for the
money side). Desktop and phone pass.

## Changed behaviour
First link takes quotations only; invoices come on the second link.
Closing needs the new end date and, once a quotation is accepted, Finance,
hand-off, payment and a signed-off invoice.

## Remains
Legacy PRO strings (case page, portal) are still English only; new
strings have Arabic. Arabic is awaiting native review. The explain text
in `proExplain.ts` is a local table. The sample payment account is
fictional ('Sample Commercial A').
