# Payroll cash-flow forecast (desk idea `desk-cashflow`, 30 Nov 2026)

Status: built in the demo. Route `#/desk/cashflow`, module id
`desk-cashflow`, nav area `desk.cashflow` (Pay, This month). LEDGER 24i:
a forecast and an alert only.

## Purpose

Show whether the company's cash is likely to cover the next pay dates
(three by default, one to six) before anyone is short on the day. For
each date: the payroll file amount (need), the cash before the file
(balance plus expected receipts less earlier files), the expected
receipts, and the cover after the file (an amount, or the amount short).
When cover is under the company's alert margin the page says "Balance
may fall short on <date>" and proposes a task for Finance, which a
person books. Nothing is paid, moved, frozen or changed.

## Data read

- The pay calendar's payday and the current run's salary file amount
  (the same figure the pay run shows; read only, no headline figure is
  changed). Later pay dates repeat that file amount as an assumption the
  page states; nothing is forecast about pay that has not been prepared.
- The bank balance, through a `BalancePort`. The demo adapter reads the
  app's own sample bank statement (the last balance on or before today)
  and is labelled "Demo adapter" on screen in English and Arabic.
- Receivables, through a `ReceivablesPort`. The demo adapter reads the
  app's own sales invoices that are issued and unpaid (document number,
  due day, amount owed). A receipt is assumed paid in full on its due
  day; overdue invoices count in the first window.
- The company's alert margin: a company-entered setting, typed on the
  page, logged as an append-only desk step with undo. While none is
  entered the alert uses zero, and the page says so.

## The rule

Cash before file(i) = balance + receipts due up to date(i) - files of the
earlier dates. Cover(i) = cash before file(i) - file(i). Date(i) is short
when cover(i) is below the margin, by margin - cover(i). The arithmetic
of every figure is in its "Why this figure" drawer, line by line, with
the basis ("as we read it").

## What it does not do

It does not offer, arrange or hint at financing, lending, credit,
overdrafts, advances or invoice finance, and it does not initiate any
transfer: those are licensed activities and are not part of this product.
Rent, suppliers, tax and other payments are not read, so cover is shown
before them. It does not score anyone and names no person.

## Legal position

No legal rule is applied and none is claimed. When wages are due is the
company's own duty to read from the official text with its advisers; the
sample pay calendar is a set of planned dates, not legal deadlines. The
product states no compliance, certification or authority-acceptance
position for this screen.

## Data-protection note

The page shows pay totals and bank figures, so it is closed to the IT
seat, to read-only seats, to managers and to employees; HR and the
General manager open it. Hide amounts masks every amount, on the page,
in the drawer and in the file. The port contract carries a balance, a day
and, per receivable, a document number, due day and amount: never an
account number, a customer's private content, a message or a location.
The audit line carries the action only, never an amount or a name.

## What a real connector needs

- The client's own bank access (an account-information service the bank
  offers, with the client's consent) for the balance, behind the same
  `BalancePort`; and the client's ledger or sales system for
  `ReceivablesPort`.
- A decision by the client on the collection-delay assumption and the
  other outgoings to include (rent, suppliers, tax), each as a
  company-entered setting.
- Counsel's and the client's data-protection review of reading bank
  balances; a data-processing agreement with whichever party supplies
  the feed.
