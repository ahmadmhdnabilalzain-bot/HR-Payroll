import type { Role } from "../demo/state";

/**
 * A background-check order for one candidate or new joiner, as an
 * append-only event log. The steps: the subject, consent (first), the
 * checks, the documents, sending to the labelled Demo provider, the
 * result (by the demo clock), and HR's decision, which closes the order.
 * Nothing here is a legal requirement or an authority's acceptance: it
 * is the client's own checklist, run with a Demo connector.
 */
export const PROVIDER_NAME = "Demo provider (Demo connector)";
/** Days after sending before the Demo provider's result is ready. */
export const READY_AFTER_DAYS = 2;
/** A person joined within this many days is a new joiner. */
export const NEW_JOINER_DAYS = 90;

export type CheckId = "identity" | "employment" | "education";
export const CHECK_IDS: readonly CheckId[] = ["identity", "employment",
  "education"];

export type SubjectKind = "candidate" | "joiner";
export interface Subject { kind: SubjectKind; id: string }

export interface Stamp { by: string; role: Role; on: string }

export type DocStep = "requested" | "received" | "checked";
export const DOC_STEPS: readonly DocStep[] = ["requested", "received",
  "checked"];

export interface DocRow {
  id: CheckId;
  requested: Stamp | null;
  received: Stamp | null;
  checked: Stamp | null;
}

export type Outcome = "clear" | "review" | "none";
export interface ResultRow { check: CheckId; outcome: Outcome }

export interface Order {
  id: string;
  subject: Subject;
  opened: Stamp;
  consent: (Stamp & { date: string; note: string }) | null;
  checks: CheckId[];
  docs: DocRow[];
  sent: Stamp | null;
  collected: (Stamp & { rows: ResultRow[] }) | null;
  decision: (Stamp & { verdict: "clear" | "hold"; reason: string }) | null;
}

export type Op =
  | { k: "open"; subject: Subject }
  | { k: "consent"; date: string; note: string }
  | { k: "checks"; checks: CheckId[] }
  | { k: "doc"; check: CheckId; step: DocStep }
  | { k: "send" }
  | { k: "collect" }
  | { k: "decide"; verdict: "clear" | "hold"; reason: string }
  | { k: "undo"; of: number };

export interface OrderEvent {
  seq: number;
  orderId: string;
  by: string;
  role: Role;
  on: string;
  op: Op;
}

export interface Fold { orders: Order[] }

export const FOLD0: Fold = { orders: [] };

export type StatusId = "consent" | "checks" | "documents" | "requested" |
  "progress" | "ready" | "decision" | "cleared" | "held";

/** Days from 1970-01-01 to an ISO date, by arithmetic only (no Date). */
export function dayNo(iso: string): number {
  const y0 = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7));
  const d = Number(iso.slice(8, 10));
  const y = m <= 2 ? y0 - 1 : y0;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const mp = m > 2 ? m - 3 : m + 9;
  const doy = Math.floor((153 * mp + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export const dayDiff = (to: string, from: string): number =>
  dayNo(to) - dayNo(from);

/** The demo's today, minus n days, as ISO. */
export function daysBefore(iso: string, n: number): string {
  const z = dayNo(iso) - n + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) +
    Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe /
    100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** A real calendar date written YYYY-MM-DD (checked by round trip). */
export function isRealDate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return daysBefore(iso, 0) === iso;
}

/** The Demo provider's answer: a pure function of order and check. */
export function demoOutcome(orderId: string, check: CheckId): Outcome {
  let h = 2166136261;
  for (const ch of `${orderId}:${check}`) {
    h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  }
  const code = h % 10;
  return code < 1 ? "none" : code < 3 ? "review" : "clear";
}

export const subjectKey = (s: Subject): string => `${s.kind}:${s.id}`;

export const allReceived = (o: Order): boolean =>
  o.docs.length > 0 && o.docs.every((x) => x.received !== null);

const put = (f: Fold, id: string, fn: (o: Order) => Order): Fold =>
  ({ ...f, orders: f.orders.map((o) => o.id === id ? fn(o) : o) });

const stamp = (e: OrderEvent): Stamp => ({ by: e.by, role: e.role,
  on: e.on });

/** One step. Null when the step is not allowed (the reducer refuses). */
export function applyEvent(f: Fold, e: OrderEvent): Fold | null {
  const o = e.op;
  if (e.role !== "hr") return null;
  if (o.k === "open") {
    const key = subjectKey(o.subject);
    if (f.orders.some((x) => x.decision === null &&
      subjectKey(x.subject) === key)) return null;
    const order: Order = { id: e.orderId, subject: o.subject,
      opened: stamp(e), consent: null, checks: [], docs: [], sent: null,
      collected: null, decision: null };
    return { ...f, orders: [...f.orders, order] };
  }
  const x = f.orders.find((z) => z.id === e.orderId);
  if (x === undefined || x.decision !== null) return null;
  switch (o.k) {
    case "consent":
      return x.consent !== null || o.note.trim() === "" ||
        !isRealDate(o.date) || o.date > e.on ? null
        : put(f, x.id, (z) => ({ ...z, consent: { ...stamp(e),
          date: o.date, note: o.note.trim() } }));
    case "checks": {
      const picked = [...new Set(o.checks)];
      if (x.consent === null || x.checks.length > 0 || picked.length === 0 ||
        picked.some((c) => !CHECK_IDS.includes(c))) return null;
      return put(f, x.id, (z) => ({ ...z, checks: picked,
        docs: picked.map((c): DocRow => ({ id: c, requested: null,
          received: null, checked: null })) }));
    }
    case "doc": {
      const row = x.docs.find((r) => r.id === o.check);
      if (row === undefined || x.sent !== null) return null;
      const ok = o.step === "requested" ? row.requested === null
        : o.step === "received" ? row.requested !== null &&
          row.received === null
          : row.received !== null && row.checked === null;
      return !ok ? null : put(f, x.id, (z) => ({ ...z, docs: z.docs.map(
        (r) => r.id === o.check ? { ...r, [o.step]: stamp(e) } : r) }));
    }
    case "send":
      return x.consent === null || x.sent !== null || !allReceived(x)
        ? null : put(f, x.id, (z) => ({ ...z, sent: stamp(e) }));
    case "collect": {
      if (x.sent === null || x.collected !== null ||
        dayDiff(e.on, x.sent.on) < READY_AFTER_DAYS) return null;
      const rows = x.checks.map((c): ResultRow => ({ check: c,
        outcome: demoOutcome(x.id, c) }));
      return put(f, x.id, (z) => ({ ...z, collected: { ...stamp(e), rows } }));
    }
    case "decide": {
      const review = x.collected !== null &&
        x.collected.rows.some((r) => r.outcome !== "clear");
      const needsWhy = o.verdict === "hold" || review;
      if (x.collected === null || (needsWhy && o.reason.trim() === "")) {
        return null;
      }
      return put(f, x.id, (z) => ({ ...z, decision: { ...stamp(e),
        verdict: o.verdict, reason: o.reason.trim() } }));
    }
    default: return null;
  }
}

/** Events still in force: not an undo and not taken back. */
export function liveOf(events: readonly OrderEvent[]): OrderEvent[] {
  const gone = new Set(events.flatMap((e) => e.op.k === "undo"
    ? [e.op.of] : []));
  return events.filter((e) => e.op.k !== "undo" && !gone.has(e.seq));
}

/** Fold the live events in order; a refused step is skipped. */
export function foldOrders(events: readonly OrderEvent[]): Fold {
  let fold = FOLD0;
  for (const e of liveOf(events)) {
    fold = applyEvent(fold, e) ?? fold;
  }
  return fold;
}

/** The status by the demo's today: sending, then two days to a result. */
export function statusOf(o: Order, asOf: string): StatusId {
  if (o.decision !== null) {
    return o.decision.verdict === "clear" ? "cleared" : "held";
  }
  if (o.collected !== null) return "decision";
  if (o.sent !== null) {
    const days = dayDiff(asOf, o.sent.on);
    return days < 1 ? "requested" : days < READY_AFTER_DAYS
      ? "progress" : "ready";
  }
  if (o.consent === null) return "consent";
  if (o.checks.length === 0) return "checks";
  return "documents";
}

/** The newest live step of one order, or null. */
export function lastStep(events: readonly OrderEvent[], orderId: string)
  : OrderEvent | null {
  const mine = liveOf(events).filter((e) => e.orderId === orderId);
  return mine.at(-1) ?? null;
}
