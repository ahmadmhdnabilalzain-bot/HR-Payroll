import { MFG_BASE } from "./seed";
import type { MfgState, OeeLog, Order, OpLog, Scrap } from "./model";
import { absorb, variance } from "./math/costing";
import { planFrom } from "./plan";
import { actualOf, centreOf, goodQty, needsOf, scrapQty, standards, total4 }
  from "./world";

/**
 * The demo workshop with a month of history, so that every page opens
 * filled: orders in every state, material reserved, a partial issue,
 * scrap and rework, closed orders with a standard-against-actual
 * variance, a material plan run on the demo day with suggestions, work
 * for the capacity view and a fortnight of OEE shifts. Every event is
 * dated on or before the demo day (2026-10-27) or ahead of it, and every
 * one is marked `seed`: HISTORY, which posts nothing to the books, so the
 * default story's trial balance and headline figures do not move. The
 * values come from the same rules the screens use (standards, absorb,
 * variance), never typed in by hand.
 *
 * An order with history (MO-0001, 4, 5 and 7) is opening work from before
 * the books window: it and every later step on it post nothing, so the
 * books never hold half an order. The drafts and the waiting order are
 * live and post as they go.
 */
const MAKER = "emp-027";
const DAY = "2026-10-27";

const acc: MfgState = { ...MFG_BASE, orders: [], issues: [], receipts: [],
  scraps: [], opLogs: [], oee: [], planned: [], runs: [] };
const ord = (id: string): Order => acc.orders.find((o) => o.id === id)!;
const unit = (partId: string) => standards(MFG_BASE, {}, partId)
  .get(partId)!;

function open(n: number, partId: string, qty: number, start: string,
  due: string, released: string | null, note: string): Order {
  const rel = released !== null;
  const rt = MFG_BASE.routings.find((r) => r.partId === partId)!;
  const bom = MFG_BASE.boms.find((b) => b.partId === partId &&
    b.status === "active")!;
  const o: Order = { id: `mo-s${n}`, number: `MO-${String(n)
    .padStart(4, "0")}`, partId, qty, bomId: rel ? bom.id : "",
  routingId: rel ? rt.id : "", state: rel ? "released" : "draft", start,
  due, choose: {}, reserved: rel ? needsOf(MFG_BASE, partId, qty, {}) : [],
  std: rel ? unit(partId) : { material: 0, labour: 0, overhead: 0,
    subcontract: 0 },
  ops: rel ? rt.ops.map((p) => ({ seq: p.seq, state: "todo" as const,
    minutes: 0, sentOn: "", backOn: "" })) : [], source: "manual",
  plannedId: "", note, releasedOn: released ?? "", closed: null,
  seed: true, by: MAKER, on: "2026-09-30" };
  acc.orders.push(o);
  return o;
}

const touch = (o: Order): void => {
  if (o.state === "released") o.state = "inprogress";
};

function issue(id: string, partId: string, qty: number, date: string) {
  const o = ord(id);
  touch(o);
  acc.issues.push({ id: `iss-s${acc.issues.length + 1}`, orderId: id,
    partId, qty, date, value: qty * total4(unit(partId)), seed: true,
    by: MAKER });
}

function log(o: Order, l: Omit<OpLog, "id" | "orderId" | "seed" | "by">)
  : OpLog {
  const row: OpLog = { id: `opl-s${acc.opLogs.length + 1}`, orderId: o.id,
    seed: true, by: MAKER, ...l };
  acc.opLogs.push(row);
  return row;
}

function done(id: string, seq: number, minutes: number, date: string) {
  const o = ord(id);
  touch(o);
  const op = MFG_BASE.routings.find((r) => r.id === o.routingId)!.ops
    .find((x) => x.seq === seq)!;
  const c = centreOf(MFG_BASE, op.wcId)!;
  log(o, { seq, kind: "run", wcId: c.id, minutes,
    labour: absorb(minutes, c.labourPerHour),
    overhead: absorb(minutes, c.overheadPerHour), fee: 0, date });
  Object.assign(o.ops.find((x) => x.seq === seq)!, { state: "done",
    minutes });
}

function send(id: string, seq: number, date: string) {
  const o = ord(id);
  touch(o);
  Object.assign(o.ops.find((x) => x.seq === seq)!, { state: "sent",
    sentOn: date });
}

function back(id: string, seq: number, fee: number, date: string) {
  const o = ord(id);
  log(o, { seq, kind: "sub", wcId: "", minutes: 0, labour: 0, overhead: 0,
    fee, date });
  Object.assign(o.ops.find((x) => x.seq === seq)!, { state: "done",
    backOn: date });
}

function receive(id: string, qty: number, date: string) {
  const o = ord(id);
  touch(o);
  acc.receipts.push({ id: `rcv-s${acc.receipts.length + 1}`, orderId: id,
    qty, date, value: qty * total4(o.std), seed: true, by: MAKER });
}

function scrap(id: string, qty: number, reason: string, date: string) {
  touch(ord(id));
  acc.scraps.push({ id: `scr-s${acc.scraps.length + 1}`, orderId: id,
    kind: "scrap", qty, minutes: 0, wcId: "", reason, date, by: MAKER });
}

function rework(id: string, qty: number, minutes: number, wcId: string,
  reason: string, date: string) {
  const o = ord(id);
  touch(o);
  const c = centreOf(MFG_BASE, wcId)!;
  const sc: Scrap = { id: `scr-s${acc.scraps.length + 1}`, orderId: id,
    kind: "rework", qty, minutes, wcId, reason, date, by: MAKER };
  acc.scraps.push(sc);
  log(o, { seq: 0, kind: "rework", wcId, minutes, scrapId: sc.id,
    labour: absorb(minutes, c.labourPerHour),
    overhead: absorb(minutes, c.overheadPerHour), fee: 0, date });
}

function close(id: string, date: string) {
  const o = ord(id);
  const v = variance({ goodQty: goodQty(acc, id), stdPerUnit: o.std,
    actual: actualOf(acc, id), scrapQty: scrapQty(acc, id) });
  o.state = "done";
  o.closed = { date, by: MAKER, total: v.total,
    materialUsage: v.materialUsage + v.scrapLoss,
    conversion: v.conversion, subcontract: v.subcontract };
}

// Done: five desks, built a fortnight ago, dearer than standard by time.
open(1, "part-s9", 5, "2026-10-12", "2026-10-14", "2026-10-12",
  "Built before the module; for the history.");
issue("mo-s1", "part-s7", 5, "2026-10-12");
issue("mo-s1", "part-s8", 5, "2026-10-12");
issue("mo-s1", "part-s4", 10, "2026-10-12");
done("mo-s1", 10, 150, "2026-10-13");
receive("mo-s1", 5, "2026-10-14");
close("mo-s1", "2026-10-14");

// Drafts a person can release.
open(2, "part-s9", 10, "2026-11-16", "2026-11-20", null, "");
open(3, "part-s10", 6, "2026-11-23", "2026-11-25", null, "");

// In progress, with the subcontract step out at the coater.
open(4, "part-s8", 10, "2026-10-19", "2026-10-30", "2026-10-19",
  "Leg sets for the desk orders.");
issue("mo-s4", "part-s3", 40, "2026-10-20");
issue("mo-s4", "part-s6", 6, "2026-10-20");
issue("mo-s4", "part-s4", 10, "2026-10-20");
done("mo-s4", 10, 70, "2026-10-21");
send("mo-s4", 20, "2026-10-22");

// Done: eight cabinets, one cracked panel, a little extra oak.
open(5, "part-s12", 8, "2026-10-13", "2026-10-22", "2026-10-13",
  "Customer order, demo.");
issue("mo-s5", "part-s1", 28, "2026-10-14");
issue("mo-s5", "part-s11", 16, "2026-10-14");
issue("mo-s5", "part-s4", 32, "2026-10-14");
issue("mo-s5", "part-s5", 8, "2026-10-14");
done("mo-s5", 10, 135, "2026-10-15");
done("mo-s5", 20, 270, "2026-10-16");
done("mo-s5", 30, 120, "2026-10-17");
scrap("mo-s5", 1, "Cracked panel", "2026-10-17");
receive("mo-s5", 7, "2026-10-21");
close("mo-s5", "2026-10-22");

// Released and waiting: its material is held, nothing issued yet.
open(6, "part-s10", 4, "2026-10-28", "2026-11-12", "2026-10-26",
  "Shelf units for the showroom.");

// In progress: partial issue, a split panel scrapped, one door reworked.
open(7, "part-s12", 6, "2026-10-23", "2026-10-30", "2026-10-23",
  "Customer order, demo.");
issue("mo-s7", "part-s1", 14, "2026-10-24");
issue("mo-s7", "part-s11", 12, "2026-10-24");
issue("mo-s7", "part-s4", 24, "2026-10-24");
issue("mo-s7", "part-s5", 6, "2026-10-24");
done("mo-s7", 10, 100, "2026-10-26");
scrap("mo-s7", 1, "Split panel when cutting", "2026-10-26");
rework("mo-s7", 1, 20, "wc-s1", "Door re-cut to size", "2026-10-26");

// Orders with no history yet are live, not opening work: their steps post.
for (const id of ["mo-s2", "mo-s3", "mo-s6"]) ord(id).seed = false;

// Released for next week: desk tops, the first work at the saw.
open(8, "part-s7", 10, "2026-10-28", "2026-11-06", "2026-10-27",
  "Tops for the two desk orders.");
ord("mo-s8").seed = false;

// Fourteen days of shifts at each centre (a Friday and weekend off).
const DAYS = ["2026-10-12", "2026-10-13", "2026-10-14", "2026-10-15",
  "2026-10-19", "2026-10-20", "2026-10-21", "2026-10-22", "2026-10-26",
  "2026-10-27"];
const SHAPE: Record<string, [number, number, number, number, number]> = {
  "wc-s1": [5, 70, 66, 32, 480], "wc-s2": [25, 15, 14, 55, 480],
  "wc-s3": [15, 26, 25, 28, 480] };
const oee: OeeLog[] = [];
for (const [wc, [ideal, units, good, down, planned]] of Object.entries(
  SHAPE)) {
  DAYS.forEach((date, i) => {
    const wob = (i * 7 + wc.length) % 6;
    oee.push({ id: `oee-s${oee.length + 1}`, wcId: wc, date,
      plannedMin: planned, downMin: down + wob * 4,
      idealMinPerUnit: ideal, units: units - wob * 2,
      good: Math.max(0, good - wob * 2 - (i % 3 === 0 ? 1 : 0)),
      by: MAKER });
  });
}

const run = planFrom(null, { ...acc, oee }, DAY, 60);
const planned = run.planned.map((p, i) => ({ id: `pln-${i + 1}`,
  partId: p.partId, kind: p.kind, qty: p.qty, dueDate: p.dueDate,
  releaseDate: p.releaseDate, late: p.late, reason: p.reason,
  state: "open" as const, madeRef: "" }));

export const MFG_SEEDED: MfgState = { ...acc, oee, planned,
  runs: [{ id: "run-s1", date: DAY, by: MAKER, horizon: 60,
    planned: planned.map((p) => p.id), shortages: run.shortages }],
  next: { ...acc.next, order: 9, issue: acc.issues.length + 1,
    receipt: acc.receipts.length + 1, scrap: acc.scraps.length + 1,
    oplog: acc.opLogs.length + 1, run: 2, planned: planned.length + 1,
    oee: oee.length + 1 } };
