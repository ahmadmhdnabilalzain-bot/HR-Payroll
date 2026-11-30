import type { PoRef, World } from "./model";

/**
 * Units stock itself has booked against one purchase order line (stock
 * in with a `po`, less any that were taken back). Purchase reports what
 * was ordered; what is still to come is that less this, so the two
 * modules agree without either holding the other's state.
 * (The receipt form and the port-driven helpers live in this file.)
 */
export function receivedAgainst(w: World, po: PoRef): number {
  const back = new Set(w.moves.filter((m) => m.voids !== null)
    .map((m) => m.voids));
  return w.moves.filter((m) => m.po !== null && m.po.id === po.id &&
    m.po.line === po.line && m.kind === "in" && !back.has(m.id))
    .reduce((n, m) => n + m.qty, 0);
}
