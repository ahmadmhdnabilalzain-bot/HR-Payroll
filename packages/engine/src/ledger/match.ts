/**
 * The three-way match of a bill against an order and its receipts
 * (spec 3.15), pure. Purchase orders and goods receipts are not built
 * in this product yet (Plan 16 table 1602 is not on this branch), so a
 * bill with no order reference answers `no-order-on-file`, never a
 * pass. A result is a list of differences for a person to read.
 */
export interface MatchLine {
  /** The line key both sides share (an item or a line number). */
  key: string;
  quantity: bigint;
  /** Unit price in fils. */
  unitPrice: bigint;
}

export interface MatchOrder {
  reference: string;
  lines: readonly MatchLine[];
}

export type MatchOutcome =
  | { status: "no-order-on-file" }
  | { status: "no-receipt-on-file" }
  | { status: "matched" }
  | { status: "differs"; differences: MatchDifference[] };

export interface MatchDifference {
  key: string;
  code: "NOT_ORDERED" | "OVER_ORDERED" | "OVER_RECEIVED" | "PRICE_DIFFERS";
}

const sum = (lines: readonly MatchLine[]): Map<string, bigint> => {
  const m = new Map<string, bigint>();
  for (const l of lines) m.set(l.key, (m.get(l.key) ?? 0n) + l.quantity);
  return m;
};

/**
 * Billed against ordered and received. A bill line passes when its key
 * is on the order, the billed quantity is within the ordered and the
 * received quantity, and its unit price equals the ordered one.
 */
export function threeWayMatch(billed: readonly MatchLine[],
  order: MatchOrder | null, receipts: readonly MatchLine[] | null)
  : MatchOutcome {
  if (order === null) return { status: "no-order-on-file" };
  if (receipts === null || receipts.length === 0) {
    return { status: "no-receipt-on-file" };
  }
  const ordered = sum(order.lines);
  const received = sum(receipts);
  const billedQty = sum(billed);
  const price = new Map(order.lines.map((l) => [l.key, l.unitPrice]));
  const differences: MatchDifference[] = [];
  for (const [key, qty] of billedQty) {
    const o = ordered.get(key);
    if (o === undefined) differences.push({ key, code: "NOT_ORDERED" });
    else if (qty > o) differences.push({ key, code: "OVER_ORDERED" });
    else if (qty > (received.get(key) ?? 0n)) {
      differences.push({ key, code: "OVER_RECEIVED" });
    }
  }
  for (const l of billed) {
    const p = price.get(l.key);
    if (p !== undefined && p !== l.unitPrice) {
      differences.push({ key: l.key, code: "PRICE_DIFFERS" });
    }
  }
  return differences.length === 0 ? { status: "matched" }
    : { status: "differs", differences };
}
