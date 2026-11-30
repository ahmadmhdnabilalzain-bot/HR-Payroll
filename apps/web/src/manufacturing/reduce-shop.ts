import { isValidIsoDate } from "@payroll/engine";
import { isCount, isFils, isQty, type Order } from "./model";
import { clean, put, whyDate, type Host } from "./rules";
import { absorb } from "./math/costing";
import { mulDiv } from "./math/routing";
import { centreOf, goodQty, issuedQty, onHand, orderOf, reservedQty,
  scrapQty, total4, standards } from "./world";

export type ShopAction =
  | { type: "mfg-issue"; id: string; partId: string; qty: number;
    date: string; by: string }
  | { type: "mfg-return"; id: string; partId: string; qty: number;
    date: string; by: string }
  | { type: "mfg-op-done"; id: string; seq: number; minutes: number;
    date: string; by: string }
  | { type: "mfg-op-send"; id: string; seq: number; date: string;
    by: string }
  | { type: "mfg-op-back"; id: string; seq: number; fee: number;
    date: string; by: string }
  | { type: "mfg-receive"; id: string; qty: number; date: string;
    by: string }
  | { type: "mfg-scrap"; id: string; qty: number; reason: string;
    date: string; by: string }
  | { type: "mfg-rework"; id: string; qty: number; minutes: number;
    wcId: string; reason: string; date: string; by: string }
  | { type: "mfg-undo"; kind: "issue" | "receipt" | "oplog" | "scrap";
    id: string; by: string };

export const SHOP_TYPES = ["mfg-issue", "mfg-return", "mfg-op-done",
  "mfg-op-send", "mfg-op-back", "mfg-receive", "mfg-scrap", "mfg-rework",
  "mfg-undo"] as const;

const live = (o: Order | undefined): o is Order => o !== undefined &&
  (o.state === "released" || o.state === "inprogress");

/** The order's earlier steps are all done (steps run in sequence). */
const readyFor = (o: Order, seq: number): boolean => o.ops
  .filter((p) => p.seq < seq).every((p) => p.state === "done");

const setOp = (o: Order, seq: number, patch: Partial<Order["ops"][number]>)
  : Order => ({ ...o, state: "inprogress", ops: o.ops.map((p) =>
  p.seq === seq ? { ...p, ...patch } : p) });

export function reduceShop<S extends Host>(s: S, a: ShopAction): S {
  const m = s.mfg;
  if (a.type === "mfg-undo") return undo(s, a);
  const o = orderOf(m, a.id);
  if (!live(o) || whyDate(s.ledgerLog, a.date) !== null) return s;
  const set = (next: Order): S => put(s, { orders: m.orders
    .map((x) => x.id === o.id ? next : x) });
  switch (a.type) {
    case "mfg-issue": {
      const need = o.reserved.find((r) => r.partId === a.partId);
      if (need === undefined || !isQty(a.qty)) return s;
      // Stock held for other orders is not this order's to take.
      const others = reservedQty(m, a.partId) -
        Math.max(0, need.qty - issuedQty(m, o.id, a.partId));
      if (a.qty > onHand(m, a.partId) - others) return s;
      let std;
      try { std = standards(m, o.choose, a.partId).get(a.partId); }
      catch { return s; }
      if (std === undefined) return s;
      return put({ ...s, mfg: { ...m, orders: m.orders.map((x) =>
        x.id === o.id ? { ...x, state: "inprogress" as const } : x) } }, {
      issues: [...m.issues, { id: `iss-${m.next.issue}`, orderId: o.id,
        partId: a.partId, qty: a.qty, date: a.date,
        value: a.qty * total4(std), seed: false, by: a.by }],
      next: { ...m.next, issue: m.next.issue + 1 } });
    }
    case "mfg-return": {
      const out = issuedQty(m, o.id, a.partId);
      if (!isQty(a.qty) || a.qty > out) return s;
      const spent = m.issues.filter((i) => i.orderId === o.id &&
        i.partId === a.partId).reduce((n, i) => n + i.value, 0);
      return put(s, { issues: [...m.issues, { id: `iss-${m.next.issue}`,
        orderId: o.id, partId: a.partId, qty: -a.qty, date: a.date,
        value: -mulDiv(spent, a.qty, out), seed: false, by: a.by }],
      next: { ...m.next, issue: m.next.issue + 1 } });
    }
    case "mfg-op-done": {
      const p = o.ops.find((x) => x.seq === a.seq);
      const rt = m.routings.find((r) => r.id === o.routingId);
      const op = rt?.ops.find((x) => x.seq === a.seq);
      const c = centreOf(m, op?.wcId ?? "");
      if (p === undefined || op === undefined || c === undefined ||
        p.state !== "todo" || !readyFor(o, a.seq) || !isQty(a.minutes) ||
        a.minutes > 100000) return s;
      return put({ ...s, mfg: { ...m, orders: m.orders.map((x) =>
        x.id === o.id ? setOp(o, a.seq, { state: "done",
          minutes: a.minutes }) : x) } }, {
      opLogs: [...m.opLogs, { id: `opl-${m.next.oplog}`, orderId: o.id,
        seq: a.seq, kind: "run", wcId: c.id, minutes: a.minutes,
        labour: absorb(a.minutes, c.labourPerHour),
        overhead: absorb(a.minutes, c.overheadPerHour), fee: 0,
        date: a.date, seed: false, by: a.by }],
      next: { ...m.next, oplog: m.next.oplog + 1 } });
    }
    case "mfg-op-send": {
      const p = o.ops.find((x) => x.seq === a.seq);
      const op = m.routings.find((r) => r.id === o.routingId)?.ops
        .find((x) => x.seq === a.seq);
      if (p === undefined || op === undefined || op.supplier === "" ||
        p.state !== "todo" || !readyFor(o, a.seq)) return s;
      return set(setOp(o, a.seq, { state: "sent", sentOn: a.date }));
    }
    case "mfg-op-back": {
      const p = o.ops.find((x) => x.seq === a.seq);
      if (p === undefined || p.state !== "sent" || !isFils(a.fee) ||
        a.date < p.sentOn) return s;
      return put({ ...s, mfg: { ...m, orders: m.orders.map((x) =>
        x.id === o.id ? setOp(o, a.seq, { state: "done",
          backOn: a.date }) : x) } }, {
      opLogs: [...m.opLogs, { id: `opl-${m.next.oplog}`, orderId: o.id,
        seq: a.seq, kind: "sub", wcId: "", minutes: 0, labour: 0,
        overhead: 0, fee: a.fee, date: a.date, seed: false, by: a.by }],
      next: { ...m.next, oplog: m.next.oplog + 1 } });
    }
    case "mfg-receive": {
      if (!isQty(a.qty) || o.ops.some((p) => p.state !== "done") ||
        goodQty(m, o.id) + scrapQty(m, o.id) + a.qty > o.qty) return s;
      return put({ ...s, mfg: { ...m, orders: m.orders.map((x) =>
        x.id === o.id ? { ...x, state: "inprogress" as const } : x) } }, {
      receipts: [...m.receipts, { id: `rcv-${m.next.receipt}`,
        orderId: o.id, qty: a.qty, date: a.date,
        value: a.qty * total4(o.std), seed: false, by: a.by }],
      next: { ...m.next, receipt: m.next.receipt + 1 } });
    }
    case "mfg-scrap": {
      const why = clean(a.reason, 120);
      if (!isQty(a.qty) || why === "" ||
        goodQty(m, o.id) + scrapQty(m, o.id) + a.qty > o.qty) return s;
      return put({ ...s, mfg: { ...m, orders: m.orders.map((x) =>
        x.id === o.id ? { ...x, state: "inprogress" as const } : x) } }, {
      scraps: [...m.scraps, { id: `scr-${m.next.scrap}`, orderId: o.id,
        kind: "scrap", qty: a.qty, minutes: 0, wcId: "", reason: why,
        date: a.date, by: a.by }],
      next: { ...m.next, scrap: m.next.scrap + 1 } });
    }
    case "mfg-rework": {
      const c = centreOf(m, a.wcId);
      const why = clean(a.reason, 120);
      if (c === undefined || why === "" || !isQty(a.qty) ||
        a.qty > o.qty || !isQty(a.minutes) || a.minutes > 100000 ||
        !isCount(a.minutes)) return s;
      return put({ ...s, mfg: { ...m, orders: m.orders.map((x) =>
        x.id === o.id ? { ...x, state: "inprogress" as const } : x) } }, {
      scraps: [...m.scraps, { id: `scr-${m.next.scrap}`, orderId: o.id,
        kind: "rework", qty: a.qty, minutes: a.minutes, wcId: c.id,
        reason: why, date: a.date, by: a.by }],
      opLogs: [...m.opLogs, { id: `opl-${m.next.oplog}`, orderId: o.id,
        seq: 0, kind: "rework", wcId: c.id, minutes: a.minutes,
        scrapId: `scr-${m.next.scrap}`,
        labour: absorb(a.minutes, c.labourPerHour),
        overhead: absorb(a.minutes, c.overheadPerHour), fee: 0,
        date: a.date, seed: false, by: a.by }],
      next: { ...m.next, scrap: m.next.scrap + 1,
        oplog: m.next.oplog + 1 } });
    }
  }
}

/** Taking a step back removes it, and with it its journal (the books
 * derive from these lists). Refused once the order is closed, for a
 * seeded row, or when the stock would go below nothing. */
function undo<S extends Host>(s: S, a: Extract<ShopAction,
  { type: "mfg-undo" }>): S {
  const m = s.mfg;
  const row = a.kind === "issue" ? m.issues.find((x) => x.id === a.id)
    : a.kind === "receipt" ? m.receipts.find((x) => x.id === a.id)
      : a.kind === "oplog" ? m.opLogs.find((x) => x.id === a.id)
        : m.scraps.find((x) => x.id === a.id);
  if (row === undefined) return s;
  if ("seed" in row && row.seed) return s;
  const o = orderOf(m, row.orderId);
  if (!live(o) || whyDate(s.ledgerLog, row.date) !== null) return s;
  // History on a seeded order stays: its scrap rows carry no flag.
  if (o.seed && (a.kind === "scrap" || a.kind === "oplog")) return s;
  switch (a.kind) {
    case "issue": {
      const r = row as (typeof m.issues)[number];
      // Only the latest row of an order and part can be taken back, so a
      // later return is never left without its issue.
      const at = m.issues.findIndex((x) => x.id === a.id);
      if (m.issues.slice(at + 1).some((x) => x.orderId === r.orderId &&
        x.partId === r.partId)) return s;
      const next = put(s, { issues: m.issues.filter((x) => x.id !== a.id) });
      // Taking back a return puts units out again: they must exist.
      return r.qty < 0 && onHand(next.mfg, r.partId) < 0 ? s : next;
    }
    case "receipt": {
      const next = put(s, { receipts: m.receipts
        .filter((x) => x.id !== a.id) });
      return onHand(next.mfg, o.partId) < 0 ? s : next;
    }
    case "scrap": {
      const sc = m.scraps.find((x) => x.id === a.id);
      if (sc === undefined || sc.kind !== "scrap") return s;
      return put(s, { scraps: m.scraps.filter((x) => x.id !== a.id) });
    }
    case "oplog": {
      const l = m.opLogs.find((x) => x.id === a.id);
      if (l === undefined) return s;
      if (l.kind === "rework") {
        return put(s, { opLogs: m.opLogs.filter((x) => x.id !== a.id),
          scraps: m.scraps.filter((x) => x.id !== l.scrapId) });
      }
      // The later steps must be taken back first.
      if (o.ops.some((p) => p.seq > l.seq && p.state !== "todo")) return s;
      if (goodQty(m, o.id) > 0) return s;
      const back = l.kind === "sub" ? "sent" as const : "todo" as const;
      return put({ ...s, mfg: { ...m, orders: m.orders.map((x) =>
        x.id === o.id ? { ...x, ops: x.ops.map((p) => p.seq === l.seq
          ? { ...p, state: back, minutes: 0, backOn: "" } : p) } : x) } }, {
      opLogs: m.opLogs.filter((x) => x.id !== a.id) });
    }
  }
}
