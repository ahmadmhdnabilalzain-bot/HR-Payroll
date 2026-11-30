import { daysBetween, isValidIsoDate } from "../dates";
import type {
  Amounts, DeliveryIn, GrniLineIn, LineIn, MatchFlag, MatchLineIn,
  MatchLineOut, MatchOut, MatchStatus, Performance, PriceIn,
  QuoteComparison, QuoteIn, QuoteOut, RfqLineIn, RouteRule,
  PurchaseRole, Tolerances,
} from "./types";

/*
 * Integer maths only. Every product goes through BigInt, so a quantity
 * of a billion milli at a trillion fils never loses a digit; a result
 * that will not fit a safe integer is refused, never rounded.
 */

/** A whole, non-negative, safe number, or a clear error. */
const nat = (name: string, v: unknown): number => {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < 0) {
    throw new RangeError(
      `${name}: expected a whole number from 0, got ${String(v)}`);
  }
  return v;
};

/** A BigInt back to a safe number, or a clear error. */
const safe = (name: string, v: bigint): number => {
  const n = Number(v);
  if (!Number.isSafeInteger(n)) {
    throw new RangeError(`${name}: result ${v} is too large`);
  }
  return n;
};

const isoDate = (name: string, v: unknown): string => {
  if (typeof v !== "string" || !isValidIsoDate(v)) {
    throw new RangeError(`${name}: expected an ISO date, got ${String(v)}`);
  }
  return v;
};

/** num / den rounded half up, num >= 0, den > 0. */
const halfUp = (num: bigint, den: bigint): bigint =>
  (2n * num + den) / (2n * den);

/** num / den rounded half away from zero, den > 0. */
const halfAway = (num: bigint, den: bigint): bigint =>
  num < 0n ? -halfUp(-num, den) : halfUp(num, den);

const B = BigInt;

/** Net value of a quantity at a unit price, half up. */
export const purchaseNet = (qtyMilli: number, unitFils: number): number => {
  const q = nat("qtyMilli", qtyMilli);
  const u = nat("unitFils", unitFils);
  return safe("purchaseNet", halfUp(B(q) * B(u), 1000n));
};

/** Net, VAT and gross of a line (half up on net and on VAT). */
export const lineAmounts = (l: LineIn): Amounts => {
  const net = purchaseNet(l.qtyMilli, l.unitFils);
  const bp = nat("vatBp", l.vatBp);
  const vat = safe("vat", halfUp(B(net) * B(bp), 10000n));
  return { net, vat, gross: safe("gross", B(net) + B(vat)) };
};

/** Sum of the lines' amounts. */
export const orderTotals = (ls: readonly LineIn[]): Amounts => {
  let net = 0n;
  let vat = 0n;
  for (const l of ls) {
    const a = lineAmounts(l);
    net += B(a.net);
    vat += B(a.vat);
  }
  return {
    net: safe("net", net), vat: safe("vat", vat),
    gross: safe("gross", net + vat),
  };
};

/** The roles that must sign off a purchase of this size for this cost
 * centre: the rule of that centre, else the "*" rule; the first rung
 * whose limit covers the amount. [] when no rule applies. */
export const signOffRoute = (amountFils: number, costCentre: string,
  rules: readonly RouteRule[]): PurchaseRole[] => {
  const amount = nat("amountFils", amountFils);
  const rule = rules.find((r) => r.costCentre === costCentre)
    ?? rules.find((r) => r.costCentre === "*");
  if (rule === undefined) return [];
  for (const t of rule.tiers) {
    if (t.upToFils === null || amount <= nat("upToFils", t.upToFils)) {
      return [...t.steps];
    }
  }
  return [];
};

const priceOf = (q: QuoteIn, lineId: string): number | null => {
  const p = Object.prototype.hasOwnProperty.call(q.prices, lineId)
    ? q.prices[lineId] : undefined;
  if (p === null || p === undefined) return null;
  return nat(`price ${q.supplierId}/${lineId}`, p);
};

/** Compare quotes line by line (see QuoteComparison). */
export const compareQuotes = (lines: readonly RfqLineIn[],
  quotes: readonly QuoteIn[], asOf: string): QuoteComparison => {
  const day = isoDate("asOf", asOf);
  for (const l of lines) nat(`qtyMilli ${l.id}`, l.qtyMilli);
  const expired = quotes.map((q) => {
    nat(`leadDays ${q.supplierId}`, q.leadDays);
    return isoDate(`validUntil ${q.supplierId}`, q.validUntil) < day;
  });
  const prices = quotes.map((q) => lines.map((l) => priceOf(q, l.id)));
  // Lowest valid price per line, and the supplier that takes the line.
  const low = lines.map((_, li) => {
    let min: number | null = null;
    quotes.forEach((_q, qi) => {
      const p = prices[qi][li];
      if (!expired[qi] && p !== null && (min === null || p < min)) min = p;
    });
    return min;
  });
  const bestByLine: Record<string, string | null> = {};
  lines.forEach((l, li) => {
    let pick: QuoteIn | null = null;
    quotes.forEach((q, qi) => {
      if (expired[qi] || low[li] === null || prices[qi][li] !== low[li]) {
        return;
      }
      if (pick === null || q.leadDays < pick.leadDays
        || (q.leadDays === pick.leadDays && q.supplierId < pick.supplierId)) {
        pick = q;
      }
    });
    bestByLine[l.id] = pick === null ? null : (pick as QuoteIn).supplierId;
  });
  const out: QuoteOut[] = quotes.map((q, qi) => {
    let total = 0n;
    const qLines = lines.map((l, li) => {
      const unit = prices[qi][li];
      const net = unit === null ? null : purchaseNet(l.qtyMilli, unit);
      if (net !== null) total += B(net);
      return {
        lineId: l.id, unitFils: unit, net,
        best: !expired[qi] && unit !== null && unit === low[li],
      };
    });
    return {
      supplierId: q.supplierId, lines: qLines,
      complete: qLines.every((x) => x.unitFils !== null),
      expired: expired[qi], netTotal: safe("netTotal", total),
      leadDays: q.leadDays, rank: null, savingFils: 0,
    };
  });
  const ranked = out.filter((q) => q.complete && !q.expired).sort((a, b) =>
    a.netTotal - b.netTotal || a.leadDays - b.leadDays
    || (a.supplierId < b.supplierId ? -1 : a.supplierId > b.supplierId
      ? 1 : 0));
  const dearest = ranked.length === 0 ? 0
    : Math.max(...ranked.map((q) => q.netTotal));
  ranked.forEach((q, i) => {
    q.rank = i + 1;
    q.savingFils = dearest - q.netTotal;
  });
  return {
    quotes: out,
    recommendedId: ranked.length === 0 ? null : ranked[0].supplierId,
    bestByLine,
  };
};

const WORST: Record<MatchStatus, number> = {
  matched: 0, "within-tolerance": 1, mismatch: 2,
};

const matchLine = (l: MatchLineIn, t: Tolerances): MatchLineOut => {
  const id = l.orderLineId;
  const orderUnit = nat(`orderUnit ${id}`, l.orderUnit);
  const received = nat(`receivedMilli ${id}`, l.receivedMilli);
  const before = nat(`billedBeforeMilli ${id}`, l.billedBeforeMilli);
  const billed = nat(`billedMilli ${id}`, l.billedMilli);
  const billedUnit = nat(`billedUnit ${id}`, l.billedUnit);
  const allowed = Math.max(0, received - before);
  const netBilled = purchaseNet(billed, billedUnit);
  const netAtOrder = purchaseNet(billed, orderUnit);
  const netVariance = netBilled - netAtOrder;
  const flags: MatchFlag[] = [];
  let excused = true;
  if (allowed === 0 && billed > 0) {
    flags.push("not-received");
    excused = false; // goods that never came are never excused
  }
  if (billed > allowed) {
    flags.push("over-billed");
    const excess = billed - allowed;
    const byPct = B(excess)
      <= halfUp(B(allowed) * B(t.qtyBp), 10000n);
    const byAbs = purchaseNet(excess, orderUnit) <= t.absFils;
    if (!byPct && !byAbs) excused = false;
  }
  const diff = billedUnit - orderUnit;
  if (diff !== 0) {
    flags.push(diff > 0 ? "price-up" : "price-down");
    const byPct = B(Math.abs(diff))
      <= halfUp(B(orderUnit) * B(t.priceBp), 10000n);
    const byAbs = Math.abs(netVariance) <= t.absFils;
    if (!byPct && !byAbs) excused = false;
  }
  const status: MatchStatus = flags.length === 0 ? "matched"
    : excused ? "within-tolerance" : "mismatch";
  return {
    orderLineId: id, status, flags,
    qtyVarianceMilli: billed - allowed,
    priceVarianceFils: diff,
    netVarianceFils: netVariance, netBilled, netAtOrder,
  };
};

/** Three-way match of order, receipts and a supplier bill, with
 * tolerances. At zero tolerance it agrees with ledger/match.ts. */
export const matchWithTolerance = (ls: readonly MatchLineIn[],
  t: Tolerances): MatchOut => {
  nat("qtyBp", t.qtyBp);
  nat("priceBp", t.priceBp);
  nat("absFils", t.absFils);
  const lines = ls.map((l) => matchLine(l, t));
  let status: MatchStatus = "matched";
  let billed = 0n;
  let atOrder = 0n;
  for (const l of lines) {
    if (WORST[l.status] > WORST[status]) status = l.status;
    billed += B(l.netBilled);
    atOrder += B(l.netAtOrder);
  }
  return {
    status, lines,
    netBilled: safe("netBilled", billed),
    netAtOrder: safe("netAtOrder", atOrder),
    netVarianceFils: safe("netVarianceFils", billed - atOrder),
  };
};

/** Value received and not yet billed, at order price (half up per
 * line, on the quantity left to bill). */
export const accruedNotBilled = (ls: readonly GrniLineIn[]): number => {
  let sum = 0n;
  for (const l of ls) {
    const left = nat("receivedMilli", l.receivedMilli)
      - nat("billedMilli", l.billedMilli);
    sum += B(purchaseNet(Math.max(0, left), l.orderUnit));
  }
  return safe("accruedNotBilled", sum);
};

/** On-time delivery and price variance of one supplier. */
export const supplierPerformance = (d: readonly DeliveryIn[],
  p: readonly PriceIn[]): Performance => {
  let deliveries = 0;
  let onTime = 0;
  let lateDays = 0n;
  for (const x of d) {
    const promised = isoDate("promised", x.promised);
    const asOf = isoDate("asOf", x.asOf);
    if (x.received === null) {
      if (promised < asOf) {
        deliveries += 1;
        lateDays += B(daysBetween(promised, asOf));
      }
      continue;
    }
    const received = isoDate("received", x.received);
    deliveries += 1;
    if (received <= promised) onTime += 1;
    else lateDays += B(daysBetween(promised, received));
  }
  const late = deliveries - onTime;
  let atOrder = 0n;
  let billed = 0n;
  for (const x of p) {
    atOrder += B(purchaseNet(x.billedMilli, x.orderUnit));
    billed += B(purchaseNet(x.billedMilli, x.billedUnit));
  }
  const variance = billed - atOrder;
  return {
    deliveries, onTime, late,
    onTimeBp: deliveries === 0 ? null
      : safe("onTimeBp", halfUp(B(onTime) * 10000n, B(deliveries))),
    avgLateDays: late === 0 ? 0 : safe("avgLateDays",
      halfUp(lateDays, B(late))),
    priceVarianceBp: atOrder === 0n ? null
      : safe("priceVarianceBp", halfAway(variance * 10000n, atOrder)),
    priceVarianceFils: safe("priceVarianceFils", variance),
  };
};
