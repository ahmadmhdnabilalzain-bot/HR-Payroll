# Reference digest: purchase and inventory depth from an earlier ERP build

Status: reference only. Not a spec, not a contract. Read it, then decide per item.
Source: an earlier Next.js + Prisma ERP built by the owner for one client (read-only study,
30 Nov 2026). No code is copied. No client, company or people names, prices or data appear
here; only domain structure and rules. Where a rule is a number, it is a default the earlier
build used, not a recommendation.

Binding for MubinFlow is docs/specs/2026-11-30-commercial-modules-contract.md (ports with
fallback, posting hook, one-way dependency). Section 8 maps the two and lists differences.

Conventions: "ERP" means the earlier build. "Role" means an account role (a key mapped to a
chart account per company), never a hard-coded account code.

---------------------------------------------------------------------------------------------
## 1. Entities, fields and relations

Common to all documents: company id on every row, a unique (company, number) document
number from a sequence, created-by, status enum, audit line on every write, amounts as
fixed-point decimals (money 2 places, unit cost 4 places, quantity 2 places), links to other
modules as plain ids looked up with the company id (no foreign key across modules).

### 1.1 Purchase side
- Requisition: number, date, requester name, department, needed-by, justification, estimated
  total, status. Lines: item, qty, estimated unit cost, optional cost centre (for service
  lines, used by the budget check), optional link to a sales order line (what this buy is for).
- RFQ (request for quotation): number, date, closing date, optional requisition, delivery
  warehouse, department, terms, status, round number and link to the previous round, award
  justification, award total and lowest total (captured at award), awarded-by and date.
  - RFQ lines: item, qty, awarded supplier (points to an invited supplier row).
  - RFQ supplier (invitation): supplier, status (invited, quoted, declined), quote ref and date,
    valid-until, lead days, payment terms, and the purchase order raised from its share.
  - RFQ quote: one price per (invited supplier, RFQ line), optional per-line lead days.
- Purchase order: number, date, supplier, delivery warehouse, optional requisition, status,
  expected date, subtotal, VAT, total, department, revision number (0 = original), award
  deviation text, optional agreement id (release against a blanket or contract), optional
  currency + exchange rate + foreign total, party name and tax number snapshot as issued.
  - Order line: line no, item, qty, unit cost, amount, received qty, billed qty (both kept in
    step by the receipt and bill services), promised date (from the supplier's
    acknowledgement), foreign unit cost and amount, tax code, cost centre, sales order line link.
- Order revision: order, revision no, reason, status (pending approval, applied, rejected),
  old and new subtotal and total, old and new expected date, JSON with full before/after line
  lists, requester, decision date. Unique per (order, revision no). The order itself stays
  one row; history is the revision rows (not a copy of the whole order per version).
- Goods receipt (GRN): number, date, order, warehouse, status (quality check pending,
  accepted, cancelled), supplier delivery ref, QC-by and QC-at, billing hold flag with
  released-by, released-at, note, landed-cost approval state, optional shipment, journal id,
  part of the value cleared against opening goods-in-transit.
  - Receipt line: order line, item, qty received, qty accepted, qty rejected (accepted +
    rejected must equal received), order unit cost, landed unit cost (what enters stock),
    traceability fields (batch/heat number, certificate), tariff code and origin.
  - Receipt charge: kind, description, amount, requested split basis, basis actually applied
    and why it differs.
- Purchase return: number, date, receipt, order, supplier, warehouse, status (draft, pending
  approval, posted, rejected, cancelled, reversed), reason, goods value at order cost, stock
  value that left, GRNI part (not yet billed), billed part, VAT, supplier debit total, price
  variance, per-bill split JSON, applied bill and amount, settled amount, journal id, reversal
  fields. Lines: receipt line, order line, item, qty, unit cost, amount, stock value, invoiced
  amount and billed unit cost, billed qty, price variance.
- Supplier bill: number, supplier ref, date, due date, supplier, optional order, optional
  project, kind (goods or expense), status (draft, posted, partially paid, paid, void),
  subtotal, VAT, total, paid amount, journal id, posted-at, party snapshot.
  - Bill line: item (goods) or expense account (expense), order line link, cost centre,
    description, qty, unit cost, amount, VAT rate and amount, tax code, and for service lines
    the part cleared from the goods-received-not-invoiced accrual.
- Supplier payment and allocations: amount, method, status (pending approval, posted, void),
  advance flag, cheque fields, post-dated cheque hold, bank account, approver. Allocation rows
  link payment to bill with an amount.
- Cash purchase: supplier, bank/cash account, warehouse, status (posted, void, pending
  approval, rejected), lines typed stock or service (stock lines carry item, service lines an
  expense account), VAT, journal id, void reason.
- Shipment advice (import): number, order, supplier, mode (sea, air, road), status (booked,
  in transit, arrived, cleared, delivered, cancelled), vessel/voyage, transport document no
  and date, ports, ETD, ETA, arrived and cleared dates, agent, customs declaration no and date,
  letter of credit link, receipt link, optional opening in-transit value and account.
  - Shipment charge: kind, amount, date incurred (expected landed costs, become receipt
    charges). Shipment container: number, size, seal, gross weight, free days at port and
    outside, discharge, gate-out and empty-return dates (drive demurrage and detention).
- Import purchase: one-step document that creates and accepts a receipt and posts a bill from
  an order, with currency, rate, goods in foreign and base currency, landing costs, reverse
  charge VAT. Import clearing rows link later agent and freight bills to it.
- Landed cost adjustment (late charge or true-up after receipt): receipt, optional shipment,
  kind, basis, signed amount, split into to-stock, to-cost-of-sales and to-variance, per
  warehouse placements JSON, reason, bill link, approval state, reversal fields, request key
  (a retry finds the posted row, never posts twice).
- Landed cost settings: split basis per charge kind per company, per-shipment basis override
  (with reason and second-person approval), duty rate per tariff code (a checking aid, never
  posted).
- Purchase agreement (blanket or contract): supplier, period, value limit, released amount,
  renewal notice days, renews-agreement link; lines with agreed price, max qty, released qty.
  Orders raised against it are "releases".
- Smaller purchase records: order chase (expediting log with next chase date), supplier
  statement and lines (matched to our books), advance shipping notice from the supplier,
  supplier qualification questionnaire, supplier compliance (licence expiry, tax number check
  date), conflict-of-interest connection (user, supplier, kind, acknowledgement), void request
  (second person must approve voiding a posted payment or bill), purchase settings per company.

### 1.2 Stock side
- Item master (group-wide): code, name, unit of measure, 3-4 level classification (group,
  family, class, commodity), kind (stock, service, non-stock charge), standard cost, reorder
  level, active flag, optional barcode, weight, stock class (trading, raw material, finished
  good) for three-stage accounting, tariff code and origin, expense/revenue role for
  non-stock items, vat class. One item code per physical condition (new, used, refurbished)
  linked to a main code, so cost and stock stay separate per condition.
- Warehouse (yard/store): company, code, name, kind (yard, store, factory, repair), active
  flag. Special system stores: goods in transit (inactive, never offered in pickers).
- Stock level: unique (item, warehouse): qty, exact value (to the minor unit), derived average
  cost, optional catch weight. This is the only balance; value is stored, not recomputed.
- Stock move (ledger): one signed row per movement, never edited: item, warehouse, date, kind
  (opening, purchase receipt, sale delivery, transfer out/in, adjustment, issue, production,
  revaluation), qty, signed value, unit cost, reference type/id/number. Revaluation rows
  carry value but no quantity.
- Stock document: kind (adjustment, transfer, issue), status (draft, pending approval, posted,
  cancelled), from and to warehouse, reason, lines with signed qty (adjustments) and unit cost.
- Stock request: kind (issue or transfer), status (draft, pending approval, approved, issued,
  shipped, received, rejected, cancelled); issues carry project/cost centre/department for
  where cost lands; lines carry qty, issued qty, received qty (shortage = issued - received).
- Stock count: warehouse, optional scope (group, family), status (counting, pending approval,
  posted, cancelled), frozen-at time, variance value, journal id. Lines freeze book qty and
  unit cost at start; counted qty, counted-by.
- Reservation: item, warehouse, qty, source (sales order, production order, maintenance
  order), source id and number, optional bin, lot and serial list, qty already consumed when
  made, status (active, released), release reason.
- Opening stock document: warehouse, lines (item, qty, unit cost), status, total, journal id.
- Item yard setting: unique (item, warehouse): min qty, max qty, reorder point, bin label,
  cycle-count class (A, B, C).
- Inventory setting per company: valuation method (the ledger is always weighted average;
  the setting only picks the default view of the valuation report).
- Bins layer (optional per warehouse): warehouse bin setting (uses bins, default receiving
  and dispatch bin, receipt steps 1/2/3), bin (code, zone, aisle, level, kind: receiving,
  storage, picking, dispatch, quarantine, damaged; pick sequence; capacity), put-away rule
  (item, family or group to bin, most specific rule wins then priority), stock detail
  (qty per item, warehouse, bin, lot), stock detail move ledger. Quantity and value stay
  per item and warehouse; bins only say where.
- Lot (batch): item, number, origin, supplier, receipt, expiry date, QC status (passed, on
  hold, failed), parent lot (split/merge), grade, attributes; item stock control (lot control
  none/optional/required, pick rule first-in or first-expiry, shelf life, minimum remaining
  life on receipt, expiry alert days, serial control); serial number (status in stock, in
  transit, delivered, consumed, returned to supplier, written off; warranty-until).
- Units of measure: unit list with class and factor to the class base, per-item units
  (1 box = 50 pieces, optional barcode, preferred for purchase or sale), and the unit a
  document line was entered in kept beside the stock-unit line. Stock, cost and ledger only
  ever see the item's own stock unit.
- Planning (optional depth): per-item planning (make or buy, lead days, safety stock, lot
  sizing, min order, multiple, preferred supplier, time fence), demand forecast, MRP run,
  planned order (suggested, confirmed, dismissed; pegging JSON), MRP exception.
- Stock disposal (sale or scrap of stock at cost with gain/loss) and stock class
  reclassification (a vouchered cut-over to three-stage accounts). Both client-driven; see 7.

---------------------------------------------------------------------------------------------
## 2. Status flows and approval routes

- Requisition: draft -> pending approval -> approved (or rejected) -> ordered -> closed.
  A department-limited item list may force approval and a stated reason.
- RFQ: draft -> sent -> award pending -> awarded -> ordered (or cancelled). Invitations:
  invited -> quoted or declined. Award is allowed only from "sent", only on the latest round,
  every line must be awarded to a supplier that quoted it. Award to a non-lowest supplier needs
  a written justification and goes for approval. Orders are created one per awarded supplier,
  at quoted prices, only from an approved award.
- Purchase order: draft -> (approval if a rule applies, else straight) approved ->
  partially received -> received -> closed; cancel only while nothing is received. Status
  after receipts is re-derived from received qty on lines (a service counts as received once
  billed), not set by hand.
- Order revision (amend): allowed on approved, partly received or received orders only. One
  pending revision at a time. Goes back for approval when it raises the commitment: higher
  total, higher unit price on any line, or a new line. Otherwise applies at once. A line with
  receipts or bills cannot be removed; reduce it to the received quantity. Expected date
  cannot precede order date.
- Goods receipt: quality check pending -> accepted (or cancelled before the check).
  Optional billing hold after acceptance: released for billing by accounts or a purchasing
  manager, never by the person who received or checked it. Landed costs above a company
  percentage of goods value wait for approval before the quality check. In three-step
  warehouses the receiver and the checker must differ.
- Supplier bill: draft -> posted -> partially paid -> paid; void while unpaid. Price breach
  puts a posted bill on a payment hold, not a block. Duplicate check on supplier invoice
  number and on same total within 30 days.
- Purchase return: draft -> pending approval -> posted (or rejected, cancelled) -> reversed.
- Cash purchase: pending approval (above a rule) -> posted -> void.
- Supplier payment: pending approval -> posted -> void. Voiding a posted payment or bill
  goes through a void request that a second person decides. A payment the bank has paid
  cannot be voided, only refunded or recovered with a supplier debit note.
- Shipment: booked -> in transit -> arrived -> cleared -> delivered (cancelled). A shipment
  may arrive on several receipts; once a receipt is linked it becomes delivered.
- Stock count: counting -> (no differences: closed and posted at once) pending approval ->
  posted; a rejected count returns to counting. One open count per scope per warehouse.
- Stock request: issue: draft -> pending approval -> approved -> issued. Transfer: draft ->
  pending approval -> approved -> shipped -> received; partial deliveries allowed; closing the
  receipt writes the shortage off. A transfer can go back to draft while nothing has shipped.
- Stock adjustment, opening stock, stock disposal: draft -> pending approval -> posted.
- Approval engine (generic, not per module): a rule per company says "documents of this type
  at or above this amount need approval"; chains of levels addressed to a role or named
  users, any-one or all; larger amounts add levels; the requester or preparer can never
  decide; delegation and escalation; no rule means it goes ahead. Purchase-side routed types:
  requisition, order, return, RFQ award, supplier payment, payment request, cash purchase,
  order revision, landed cost override. Stock-side: adjustment, transfer, count, opening
  stock, disposal. Bills and deliveries have no approval step of their own (bills are
  guarded by the match, tolerance hold and duplicate check instead).
- Separation of duties recorded in the repo: requester != approver; receiver != quality
  checker (three-step); checker != billing releaser; conflict-of-interest register blocks a
  user from awarding to, approving an order for, or approving payment to a connected supplier.

---------------------------------------------------------------------------------------------
## 3. Business rules worth copying

### 3.1 Three-way match and receipt vs bill
- A goods bill line may not bill more than received, released for billing, and not yet billed:
  billable = max(0, received - held - already billed). Held = accepted qty on receipts with
  an active billing hold, net of posted returns from them.
- A service line (no goods receipt) is matched two-way: the ordered qty caps billing. A
  company switch (default off) lets services be received with a non-stock receipt that
  accrues expense to GRNI at order price, dated when the service was received, so cost lands
  in the right month; the bill then clears GRNI and charges any price difference to expense.
- Receipt qty cannot exceed outstanding = ordered - received - waiting-for-quality-check.
  Accepted + rejected must equal received on every line (one quality result per line).
- Price tolerance (per company, defaults 2 percent and a small fixed amount, the greater of
  the two counts, per bill line): a line priced above the order price by more than the
  allowance puts the bill on a payment hold (reason recorded). A price at or below the order
  price never breaches. The bill still posts and its variance accounting is unchanged.
- Duplicate invoice: same number (however typed) with the same total is refused unless an
  override reason is given; other matches post with a warning kept on the bill.
- Partial receipts and partial bills are normal: order and line status derive from
  received/billed qty; later bills use an exact-remainder rule so the parts add up to the
  line to the minor unit.
- Over-receipt is refused (no tolerance percentage in the ERP); a revision is the route.
- Price compare is before VAT (VAT is recoverable); bids are compared on net amounts.

### 3.2 Landed cost
- Charges are spread over accepted receipt lines. Default basis value; optional per-kind
  basis (freight and handling by weight, duty and insurance by value; quantity and volume
  also offered). Each charge's shares are rounded to the minor unit and the last line takes
  the remainder so every charge adds up exactly. A weight basis falls back to value as a
  whole when any accepted line has no weight, and the receipt records that.
- Never capitalise: demurrage, detention, port storage, penalties, interest and discounting
  charges (refused by kind and by words on the line). They go on an expense bill.
- Import VAT is not cost (recoverable); only non-recoverable duty is. Bank charges for
  opening and handling are cost; usance interest is finance cost.
- Late charge or true-up after the receipt: positive adds cost, split between stock still
  held (revalues stock), stock already sold or used (to cost of sales), and items at a
  released standard price (to variance). Negative reduces. Large or negative ones need
  second-person approval. Retry-safe via a request key. Reversible by a mirrored journal.
- Shipment's expected charges become receipt charges; charges above the expected amount per
  kind (across all of the shipment's live receipts) need a stated reason (stops a cost being
  added twice).
- A clearing or freight invoice clears the accrual only up to what is still accrued; above
  that it is first posted as a late landed cost. An invoice below the accrual leaves a
  remainder: the ERP never built a "close import" step (recorded gap).

### 3.3 Valuation, negative stock, movements
- One costing method for the ledger: weighted average per item per warehouse, with exact
  stored value. In: add value. Out: leaves at value x qty out / qty held, rounded once; the
  last unit out takes whatever value remains, so a zero-quantity balance holds zero value.
  The value posted to the ledger is exactly the value returned by the stock routine, so
  stock and ledger cannot drift. FIFO and LIFO existed only as dormant report code; the
  owner decided average cost only.
- Negative stock is refused (message names item, warehouse, quantities). No policy switch.
- All stock changes go through one function; multi-line documents lock all balance rows up
  front in a fixed order (item, then warehouse) to avoid deadlocks.
- Movements dated in a closed period are refused.
- Inbound cost by source: receipt = landed unit cost; cash purchase = line cost; transfer in
  = value that left the sender; found stock/count gain = cost entered, count gain at the
  frozen book cost; opening stock = entered cost.
- Services and non-stock items never move stock or hold value.
- Reservations: available = on hand - reserved. A movement may not leave less than is
  reserved for OTHER sources; the reserving source may consume its own. Reservations are
  used up as the source delivers and end when it closes. Optional priority-ordered automatic
  reservation. (Audit lesson: initially reservations were advisory only; enforce in the
  stock routine.)
- Transfers pass through a goods-in-transit store at the value that left the sender; no
  journal on ship or receive. A shortage found on receipt is written off with a journal.
- Standard cost (optional switch, second-person release): receipts at standard with purchase
  price variance; bill price difference splits between stock still held and invoice price
  variance; month-end material ledger revalues. Treat as later depth, not v1.

### 3.4 Counts and adjustments
- A count freezes book qty and average cost per line; counting happens later. Every line must
  be counted (0 when nothing found) before submit. Compare counted qty with frozen qty plus
  net movements since the freeze (audit lesson INV-003: a frozen snapshot alone creates false
  losses when sales happen between freeze and count). Zero-cost stock found is refused.
- No differences: posts and closes at once. Differences: approval (default approver is the
  finance manager when no rule exists), then stock moves and one journal for net gains and
  losses at the frozen cost.
- One open count per scope per warehouse. Cycle counting: item class A monthly, B quarterly,
  C yearly; class set per item-yard or computed from usage value (top 80 percent A, next 15
  B, rest C); a due list ranks by overdue.
- Adjustments need a reason, go through approval above a threshold, and post found/lost to
  the stock adjustment role.

### 3.5 Replenishment and reorder
- Min/max per item-yard: when free stock (on hand - reserved) plus incoming (open order
  lines for that warehouse and transfers in transit) is at or below the reorder point,
  suggest max - position (or 2 x reorder point when no max). Whole units. A below-minimum
  flag when free < min. Shows spare free stock in other yards. Suggestions become one draft
  requisition for the chosen rows (through the purchase module's own function). A simpler
  company-wide reorder report: when free + on order < reorder level, order up to level plus
  one month's usage.
- Sales-driven shortage: for each open sales order line, need = open qty - already linked to
  requisitions/orders - own reservation - free stock (oldest order first); the rest is short.
- Optional MRP: time-phased netting, safety stock, lot sizing, multi-level explosion,
  planned orders with pegging, exceptions; confirmed planned orders become requisitions.

### 3.6 Agreements, expediting, scorecard
- Blanket/contract agreement: prices fixed per item, optional qty and value limits; a
  release's price comes from the agreement and its value counts against the limit; expiry
  warning N days before end; renewal link.
- Expediting: chase log with next chase date, promised dates from supplier acknowledgement,
  late-order list.
- Supplier scorecard: 40 percent on-time delivery, 40 percent quality (rejection rate at
  quality check), 20 percent price versus the average price paid to all suppliers.
- Early-payment discount terms ("2/10 net 30"): discount on whole invoice, VAT reduced by the
  same share; implied annual return shown.

---------------------------------------------------------------------------------------------
## 4. Journals: which events post, to which account roles

Roles used (names are role keys, not account codes): INVENTORY (or per stock class: raw
materials, finished goods; work in progress separate), GRNI (goods received not invoiced),
ACCRUED_LANDED_COSTS, TRADE_PAYABLES, INPUT_VAT, COGS, STOCK_ADJUSTMENT (stock adjustments
and write-offs), PURCHASE_PRICE_VARIANCE, INVOICE_PRICE_VARIANCE, STOCK_IN_TRANSIT,
OPENING_BALANCE_EQUITY, ADVANCES_TO_SUPPLIERS, BANK/CASH (the ledger account behind the
chosen bank or cash account), PDC_PAYABLE, STOCK_WRITE_DOWN_EXPENSE and ALLOWANCE,
STANDARD_PRICE_REVALUATION. All stock-side lines take their account from one function
(a test forbids literal inventory accounts elsewhere).

| Event | Debit | Credit |
|---|---|---|
| Requisition, RFQ, order, order revision, shipment booking | nothing | nothing |
| Goods receipt accepted at quality check | INVENTORY at accepted qty x landed unit cost | GRNI at order cost; ACCRUED_LANDED_COSTS for the charges |
| Receipt at a released standard price | INVENTORY at standard; PPV if dearer | GRNI at order cost; accrual; PPV if cheaper |
| Service/non-stock receipt (switch on) | expense role of the item, order-line cost centre | GRNI |
| Goods bill posted | GRNI (at received value); INPUT_VAT | TRADE_PAYABLES total |
| Goods bill, price differs from receipt | GRNI at received value; INVENTORY for the share still on stock (moving average items); INVOICE_PRICE_VARIANCE for the rest; INPUT_VAT | TRADE_PAYABLES; a favourable difference flips its line |
| Goods bill with service lines, two-way | GRNI for goods; service expense accounts; INPUT_VAT | TRADE_PAYABLES |
| Expense bill (services, overheads, freight/customs invoices) | the line's account (expense, or ACCRUED_LANDED_COSTS to clear an import accrual), tagged with project/cost centre; INPUT_VAT | TRADE_PAYABLES |
| Demurrage, detention, storage, penalty | expense account | TRADE_PAYABLES (never stock cost) |
| Bill voided (unpaid) | mirror image | mirror image |
| Late landed cost, positive | INVENTORY (share on stock); COGS (share already sold/used); PPV (standard-price items) | ACCRUED_LANDED_COSTS |
| Late landed cost, negative | ACCRUED_LANDED_COSTS | the same accounts as the positive debit side |
| Import purchase, receipt step | INVENTORY (goods + landing costs) | GRNI (goods); ACCRUED_LANDED_COSTS (landing) |
| Import purchase, bill step | GRNI; INPUT_VAT (reverse charge) | TRADE_PAYABLES in foreign currency; OUTPUT_VAT (reverse charge) |
| Cash purchase | INVENTORY (stock lines); expense accounts; INPUT_VAT | bank/cash |
| Purchase return | GRNI (part not yet billed); TRADE_PAYABLES (billed part incl. VAT); STOCK_ADJUSTMENT (loss) or INVOICE_PRICE_VARIANCE | INVENTORY (value that left); INPUT_VAT reversed on the billed part; STOCK_ADJUSTMENT (gain) |
| Supplier advance | TRADE_PAYABLES, or ADVANCES_TO_SUPPLIERS when advances are held apart | bank (or PDC_PAYABLE for a held cheque) |
| Supplier payment | TRADE_PAYABLES | bank |
| Sale delivery dispatched | COGS at value that left the warehouse | INVENTORY |
| Material issue on an approved request to project or cost centre | COGS (tagged) | INVENTORY |
| Stock adjustment: found / lost | INVENTORY / STOCK_ADJUSTMENT | STOCK_ADJUSTMENT / INVENTORY |
| Stock count, after approval | INVENTORY for gains; STOCK_ADJUSTMENT for losses | STOCK_ADJUSTMENT for gains; INVENTORY for losses |
| Opening stock, after approval | INVENTORY | OPENING_BALANCE_EQUITY |
| Transfer ship and receive | nothing (moves through the in-transit store) | nothing |
| Transfer shortage on closing receipt | STOCK_ADJUSTMENT | INVENTORY |
| Bins, lots, serials, put-away, picking, units | nothing | nothing |
| Month-end NRV write-down (voucher, approved) | STOCK_WRITE_DOWN_EXPENSE (release reverses) | STOCK_WRITE_DOWN_ALLOWANCE |
| Standard price change approved | INVENTORY or STANDARD_PRICE_REVALUATION | the other |
| Bill that received stock, voided | INVENTORY or STOCK_ADJUSTMENT | the other |

Rules: every journal posts through one function (balance, open period, account ownership);
posted entries are never edited, only reversed by a mirror entry; stock records and the
inventory account (plus in-transit store) are agreed to the minor unit by a ledger check
script (84 checks passed in the audit). One journal per event; reversal is its own journal.
The receipt journal and the bill journal use GRNI as the clearing account so the three-way
match is also an accounting match; goods received but not billed is the GRNI balance.

---------------------------------------------------------------------------------------------
## 5. Reports
Purchase: orders awaiting receipt (open qty), late orders, requisitions/RFQs/orders/receipts
/bills chain per order, supplier scorecard (on-time, rejection, price variance), price history
per item (last N prices), purchases by kind (import, RFQ, requisition, direct, expense,
intercompany), spend by department, supplier compliance (licence and tax-number expiry),
agreement register with percent used and expiry, supplier statement reconciliation, receipts
awaiting billing release, bills on hold, bid comparison (lowest per line and overall,
complete quotes only), budget check on requisitions/orders/expense bills, GRNI balance and
ageing (derived), payables ageing (finance side).
Inventory: stock status (qty per warehouse, average cost, value, reserved, free), stock
ledger per item, where-is-it (item across warehouses, bins, lots), stock summary, stock
ageing buckets, slow and non-moving (non-moving when nothing out for 2 x threshold days),
reorder report, replenishment suggestions per yard, consumption (issues grouped by project,
cost centre, department or item), valuation (as at a date; sum stored values, not
qty x rounded average; audit lesson INV-004), cycle-count due list, ABC analysis, in-transit
stock, count variance, movement register with audit trail, ledger-vs-stock reconciliation.

---------------------------------------------------------------------------------------------
## 6. Edge cases and lessons recorded in the repo's own docs
1. Reservations were advisory at first; enforce them inside the single stock function.
2. A frozen count snapshot is not a lock; reconcile with movements since the freeze.
3. Valuation reports must sum stored exact values; recomputing qty x 4-decimal average drifts
   (a few units of value per large balance).
4. Two multi-line documents touching the same items in opposite order deadlock; lock in a
   fixed order up front, and retry after a deadlock.
5. First-time balance creation by two simultaneous receipts can hit a unique constraint;
   create-if-missing then lock.
6. Backdated movements cost at today's average (known simplification); closed periods refused.
7. A purchase return at current average (not order cost) leaves a difference posted to
   stock adjustment/variance, and landed freight on returned goods is not recovered.
8. Customer returns re-entering stock at a cost unrelated to the original sale: decide a rule.
9. Zero-cost stock found on an adjustment dilutes the average: refuse it.
10. Landing-cost accrual: an invoice below the accrual leaves a remainder in stock forever;
    build a "close import" step. An invoice above it is expensed or booked as a late charge.
11. Landed cost by value alone mis-allocates (steel vs small fittings); make the basis a
    per-charge-kind setting from the start. Apply a new basis to new documents only; posted
    receipts never change (policy change not applied retrospectively).
12. Import VAT recoverable (not cost); demurrage never cost; usance interest never cost.
13. A retry or double click must not double post: request keys on posting actions, and bill
    posting accepts an idempotency key.
14. Transfers: stock moves at the sender's value; do not re-derive the incoming value from
    a rounded unit cost, pass the exact value.
15. Service lines billed before a receipt-accrual switch was turned on must not be accrued
    again on the switch (what may be received = ordered less the larger of received and billed).
16. Receipts cancelled after billing are refused; cancelling reverses its journal.
17. Past-closed-period guard also applies to stock sub-ledger months, not only the ledger.
18. Cut-over of accounting policy (three-stage costing) is a vouchered, approved, one-journal
    reclassification refused when ledger and sub-ledger disagree; never a silent setting.
19. A cheque or payment the bank has cleared cannot be voided; refund or debit note only.
20. Document numbering by "highest + 1" needs an advisory lock per (company, prefix).
21. Per-company switches, off by default, with "new documents only" semantics, kept the
    existing story stable when a rule changed (landed cost by kind, service accrual,
    cost-centre on order lines, standard costing).
22. Open questions the repo left to the owner: sub-contracted step costed once or twice;
    work in progress cut-off defined differently in three reports; FIFO ledger method.

---------------------------------------------------------------------------------------------
## 7. Client-specific: do NOT copy
- Industry content: rental/hire of equipment, shifting and delivery of hired material,
  fabrication, galvanising/job work, factory jobs on customer-owned material, scaffolding
  take-off, mill certificate and heat numbers as mandatory fields, catch weight (steel sold
  by actual kilograms), packaging and cartonisation, serial warranty claims on hoists.
- Three-stage manufacturing costing (raw material, work in progress, finished goods),
  production-order costing, labour and overhead absorption, material ledger closing, made-to-
  order specific identification, standard-cost price release. Out of scope for purchase and
  stock v1.
- Group structure: intercompany purchases, intercompany stock transfers, cross-company bill
  lines, VAT group routing, consolidation.
- Compatibility with the client's previous system (opening in-transit bridging, "import
  purchase" as a replica of that system's screen, data intake and migration checklists).
- Supplier portal, mailbox invoice intake, e-invoice (UBL) import, supplier self-registration
  and backup codes: separate product surfaces.
- Country tax specifics baked into logic: reverse-charge import VAT, customs duty at a fixed
  percentage of CIF, tariff-code duty table, trade-licence expiry, post-dated cheque law
  note. MubinFlow must derive these from its own tax-code data and UAE-only rules.
- Tenant mechanics: 86 approval document types, per-company role-based restrictions by
  yard/department/own records, advisory-lock namespaces, record restrictions.
- Wording: the ERP says "approve"; MubinFlow says "sign off / book / decline".
- All seed data, numbers of documents, defaults tuned to the client (landed cost approval
  percent, tolerance amounts, count approver role).

---------------------------------------------------------------------------------------------
## 8. Mapping to MubinFlow

MubinFlow constraints (from the contract): purchase requires `payables`, stock requires
`ledger`; purchase and stock reach each other only through typed ports in their own
`ports.ts`, each with a default when the other is off and a test for both states; postings
only as plain data `<module>Postings(state, mode): OtherPosting[]` with one journal per event,
stable id, `ruleId`, balanced lines, derived from the module's own state (so reversing a step
removes its journal and a rebuild never doubles it); no import of purchase/stock from ledger,
payables, recon, reports, shell; supplier master stays in `payables`; strings in English
and Arabic; no prices, fictional data only; approvals through the existing request and
sign-off engine with "sign off / book / decline" wording; reminders through existing
expiry/reminder machinery and Tasks.

| ERP concept | Suggested MubinFlow concept | Difference to note |
|---|---|---|
| Requisition | `purchase` requisition (draft, submitted, signed off, declined, ordered, closed) | Use MubinFlow bill/approval words; approval via existing sign-off engine, not an ERP rule table |
| RFQ, invitations, quotes, award | `purchase` quote request with per-supplier quotes and bid comparison | Keep justification-if-not-lowest and latest-round-only; skip multi-round auctions in v1 |
| Purchase order | `purchase` order (supplier id from `payables`) | ERP keeps receipt/billed qty on the line; MubinFlow derives them from state; PO is the only hard dependency of purchase and needs no stock |
| Order revision | versioned order amendments (revision rows with before/after lines) | Same re-approval rule: higher total, price or new line goes back to sign-off |
| Goods receipt + quality check | `purchase` receipt with accepted/rejected qty and billing hold | Port `receiveToStock`: stock on = movement and inventory posting; stock off = receipt record only, no movement, no GRNI (see below) |
| Billing hold / release | receipt hold for billing with a separate releaser | Keep separation of duties (receiver, checker, releaser differ) |
| Three-way match, tolerance | bill match in `payables`/`purchase` boundary: billable = received - held - billed; price tolerance per company | Bill is a `payables` document; purchase hands over lines through a port; with no `payables` the order closes at receipt (contract rule 3) |
| Supplier bill, payment, void request | existing `payables` bill/payment (draft, submitted, signed off, declined, booked, reversed) | Do not rebuild; map "posted/void" to booked/reversed; second-person void maps to sign-off of a reversal |
| GRNI | accrual role posted by `purchasePostings` only when stock is on (goods) or the service-accrual switch is on | ERP always has a receipt journal; MubinFlow with stock off should book the bill straight to the line's account (two-way) so purchase works alone |
| Landed cost, shipment, containers | `purchase` import shipment with charges and per-kind split basis; late charge as an adjustment | Needs stock for value split; with stock off capitalise nothing and expense the charges; never capitalise demurrage/detention/penalties |
| Purchase return | `purchase` return linked to receipt lines, with port `returnFromStock` | Return posts GRNI part and billed part separately; billed part becomes a `payables` debit note via port |
| Cash purchase | `purchase` direct purchase (stock and service lines) | Posts bank/cash directly through the hook; stock lines use the stock port |
| Purchase agreement | `purchase` framework agreement (price, qty, value limit, expiry reminder) | Releases are ordinary orders pointing to the agreement id; reminder via existing expiry machinery |
| Expediting, scorecard | order chase log, supplier scorecard report | Scorecard needs receipts; on-time and rejection only when receipts exist |
| Item master | `stock` item (code, unit, kind stock/service/non-stock, classification, reorder) | Purchase must work with free-text lines when stock is off; item id is optional on a purchase line |
| Units and conversions | `stock` unit list and per-item pack units | Purchase lines record entered unit and factor; stock sees only the stock unit |
| Warehouse | `stock` location | Keep kind (store, yard, in-transit hidden) |
| Bins, put-away, lots, serials | `stock` bins and batch/serial tracking (later depth) | Quantity and value stay per item and location; bins post nothing |
| Stock level + stock move ledger | `stock` balance (qty, exact value) + immutable movement ledger | Port returns value that left, so postings use exactly that figure; MubinFlow derives postings from movements in state rather than writing a journal in the same transaction |
| Valuation method | weighted average per item per location, exact value stored | Do not offer FIFO/LIFO in v1; report sums stored values |
| Negative stock | refused | Same; message names item, location, quantities |
| Reservation | `stock` reservation (source, qty, release) with free = on hand - reserved | Quote-line check port: stock off = no check, no reservation |
| Stock count, cycle count | `stock` count (freeze, count, approve, post) with ABC due list | Reconcile against movements since freeze; one open count per scope |
| Stock adjustment, opening stock | `stock` adjustment with reason, sign-off, hook posting | Opening stock credits an opening-balance role; adjustment to a write-off role |
| Transfer via in-transit store | `stock` transfer with ship and receive, in-transit location, shortage write-off | No journal on ship/receive; shortage posts |
| Replenishment, reorder | `stock` min/max suggestions that create a draft purchase requisition | One-way: stock suggests through a port the purchase module offers; with purchase off, suggestions stay a report (this reverses the ERP's direction of call, so it needs its own port) |
| Material issue to project | `stock` issue posting to cost of sales/project dimension | Needs ledger dimensions already in contract |
| Approval engine | existing request and sign-off engine | Not rebuilt; chains and delegation already exist |
| Account roles | role keys per entity in `ledger` chart | Add roles: inventory, goods received not invoiced, accrued landed costs, purchase price variance, invoice price variance, stock adjustment, cost of sales (exists), stock in transit |
| `postJournal` (called inline) | `purchasePostings` / `stockPostings` returning `OtherPosting[]` | Biggest structural difference: the ERP writes journals in the same database transaction as the document; MubinFlow's postings are pure functions of state, id-stable, rebuilt, and subject to period locks |
| Per-company switches (service accrual, landed cost by kind, standard costing) | do not copy as switches; the master has everything on (LEDGER 24dm) | Per-client removal is by deleting groups; keep these as company policy settings only where they change accounting |
| Company/branch restrictions | MubinFlow finance grants per entity | Not a role; checked by the service |

Open design decisions for MubinFlow builders (not settled by the ERP):
1. With stock off, does a received order post anything? Suggested: no; the bill is the
   posting event (two-way). With stock on: receipt posts inventory against GRNI.
2. Where the match lives: bill facts are in `payables`; purchase should expose a pure
   `billableQty` function and a tolerance check as a port the bill form can call.
3. Whether replenishment belongs to `stock` (needs purchase port) or `purchase` (needs stock
   port): contract rule 1 allows either only via a port with a fallback.
4. Idempotency: the ERP uses request keys; MubinFlow's stable event id per journal gives the
   same safety if every event has exactly one id.
