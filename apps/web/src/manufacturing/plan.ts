import { addDays } from "@payroll/engine";
import type { MfgState } from "./model";
import { stockPort } from "./ports";
import { runMrp, type MrpPart, type Supply } from "./math/mrp";
import type { BomDef } from "./math/bom";
import { activeBom, goodQty, isMade, onHand, reservedQty, scrapQty } from
  "./world";

/** The MRP inputs read off the state, and the run itself. Pure: the
 * host is only handed to the stock port (read only), and `asOf` is the
 * demo's clock. Free stock of a bought part counts the stock module's
 * free stock of its item code too, when that module is in the copy. */
export function planFrom(host: unknown, m: MfgState, asOf: string,
  horizon: number) {
  const port = stockPort();
  const parts: MrpPart[] = m.parts.map((p) => {
    const extra = port.present && p.stockCode !== "" && !isMade(p)
      ? port.free(host, p.stockCode) ?? 0 : 0;
    const b = isMade(p) ? activeBom(m, p.id) : null;
    return { id: p.id, kind: isMade(p) ? "make" as const : "buy" as const,
      leadDays: p.leadDays, lotSize: p.lotSize, safety: p.safety,
      onHand: onHand(m, p.id) + extra, reserved: reservedQty(m, p.id),
      ...(b === null ? {} : { bomId: b.id }) };
  });
  // Open buys, and orders not yet done, are supply on their due day.
  const supply: Supply[] = m.openBuys.map((b) => ({ partId: b.partId,
    qty: b.qty, date: b.date, ref: b.ref }));
  for (const o of m.orders) {
    if (o.state === "done" || o.state === "cancelled") continue;
    const left = o.qty - goodQty(m, o.id) - scrapQty(m, o.id);
    if (left > 0) supply.push({ partId: o.partId, qty: left, date: o.due,
      ref: o.number });
  }
  return runMrp({ asOf, parts, boms: m.boms as BomDef[],
    demand: m.demand.map((d) => ({ partId: d.partId, qty: d.qty,
      date: d.date })), supply, horizonDays: horizon });
}

export const horizonEnd = (asOf: string, horizon: number): string =>
  addDays(asOf, horizon);
