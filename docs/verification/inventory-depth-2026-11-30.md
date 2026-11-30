# Inventory depth (task 26), 30 Nov 2026

Branch claude/build-inventory-depth. Master repo: everything ON (24dm).
Seeds post nothing; the untouched demo has no low-stock row; headline
figures and golden text are untouched.

## What was built (apps/web/src/stock)
- **Locations and bins**: warehouse > location > bin (places.ts,
  Locations.tsx). Every movement carries `locId`; positions, average cost
  and value are per item and place, from the exact stored movement values.
- **Transfers** with an in-transit state (xfer.ts, Transfers.tsx): send,
  receive (possibly short), cancel. Both movement halves post nothing; only
  a shortage posts (Dr 5520, Cr 1320, `auto:stock:xfer:<id>`).
- **Reorder rules** (reorder.ts, Low.tsx, Items.tsx): min and max per
  item; low = free stock plus incoming at or below min; order up to max
  (or twice min when no max). Raises a requisition through the purchase
  port; without purchase, stock keeps its own reorder request.
- **Reservations** (reserve.ts, Reservations.tsx): enforced inside
  `takeOut` in plan.ts, the one function every outflow uses (stock out,
  write-off, count down, transfer, taking an in back). Release on cancel,
  expiry derived from the date, use through a stock out with `resId`.
- **Receipts from purchase orders** (ports.ts, receipts.ts, Receipts.tsx,
  docs/specs/2026-11-30-stock-purchase-port.md): stock never imports
  purchase; purchase calls `setPurchasePort`. Over-receipt refused.
- **Counts** (counts.ts, Counts.tsx): a count freezes a snapshot at a
  movement mark; the adjustment is counted less frozen, so movements made
  since the freeze are never booked as losses. Whole close refused if any
  line fails.
- **Valuation and reports with PDFs**: valuation per item and place plus
  in transit, tied to account 1320 (tie.ts); stock by location; count
  variances; low-stock PDF.
- Arabic parity (en/ar tables per slice, parity tests), audit entries for
  every action, explain drawers on every figure.

## Routes
#/stock/{locations, transfers, reservations, counts, receipts, low,
valuation, by-place, variances} besides items and movements.

## Tests
tests/unit/stock-{locations,reorder,reservations,counts,valuation}.test.ts
plus the existing three; e2e/stock-depth.spec.ts (shard payables).
Ports tested with purchase present (fake port) and absent.

## Known gaps
- No render test for Low, Receipts, Variances, By-location pages beyond
  the e2e walk; count UI not walked end to end in e2e (unit-tested).
- Items with no movements have no valuation row.
- Arabic authored by Claude: NEEDS NATIVE REVIEW.

## Demo fill (owner order: no screen empty; Deal Kit gap G9)
The default demo now opens with a believable stock room. All of it is
history or plain state that posts nothing (a finished or in-transit
transfer, a hold and an open count post nothing; seeds are code).
- **31 items in four groups** (Office supplies, IT and electronics,
  Cleaning and facilities, Safety and site), each with unit, reorder
  level and max; item groups are a new `cat` field with filter chips.
- **Three warehouses** (WH-MAIN, WH-SITE, WH-DEPOT) with a shelf and
  three bins; stock on hand at seven places.
- **A month of history** (opening counts, supplier deliveries, issues,
  one damaged item): 52 seeded movements, values worked out once by the
  app's own weighted-average rules (seed.ts), never typed.
- **Two transfers**: XFER-1 received, XFER-2 (6 packs of gloves) in
  transit. **One hold** (8 notebooks, training room, until 15 Nov). **One
  open count** (site store, half counted, one unit short found).
- **Three low items** with order suggestions: toner, hand soap, and
  notebooks (low only because of the hold: free stock, not on hand).
- **Total stock value AED 12,120.00, unchanged**, in transit included
  (AED 11,928.00 at places plus AED 192.00 in transit); the valuation
  bridge to account 1320 still agrees; stock-seed.test.ts proves it.
- **Stale copy fixed**: the Overview page described only items and
  movements; the Low and Receipts pages said purchase was absent while
  Purchase exists. The stock side of the purchase port is now installed
  by the wiring layer (wiring/purchase-stock-port.ts): open order lines
  count as incoming, requisitions go to Purchase, and receiving is done
  in Purchase (its goods receipt already moves stock, so stock offers no
  second receipt form). The words follow whether Purchase is present.
- **Sales issue from the right place** (`bestPlace`): an invoice issues
  stock from the place with the most free units, not only WH-MAIN.
- Low items seeded at the start show on the Low page and in the
  navigation count but raise no To-do or bell row until the item moves,
  so Home's counts (HR 4 waiting, 13 and 9 open) are as before.

### Figure proof for the golden text
The golden files were regenerated on this branch after merging wave8
(`GOLDEN_WRITE=1`, desktop, hr and gm). Proof that no headline figure
moved: no removed line holds 933,730.94, 938,680.94, 908,430.94,
25,300.00, 191,702.27, 1,395,284.67, 340,659.67, 759,600.00 or
295,025.00, and each appears the same number of times before and after
(933,730.94: 27 hr / 31 gm; 938,680.94: 32 / 36; 908,430.94: 27 / 27;
191,702.27: 11 / 11; 1,395,284.67: 2 / 2). 12,120.00 is on the
valuation page, now laid out per place (7 lines became 5). The changed
lines are the Stock pages (the old five-item rows, "Nothing is low",
"No transfers", "No counts yet", the old purchase sentences, and the new
rows and pages) plus a few lines of other modules that the app had moved
past the committed golden (for example "My project hours", empty-state
sentences of Purchase); they are the current text of those pages.

### Known test state
Unit: the full run has only these failures, none from stock: the three
ui-conformance ratchet tests (permitted), and `crm-removal` and
`contracts-ports` ("finds orders by number"), which also fail on
origin/claude/integration-wave8 itself (checked in a clean worktree).
The POS stock tests were rewritten for the new seed; the till issues
from the main store only (DEFAULT_LOC), by design.
