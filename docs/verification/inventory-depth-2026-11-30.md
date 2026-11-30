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
