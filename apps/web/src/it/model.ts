import type { HomeNotification } from "../demo/data/home-types";
import type { CostClass, ItAsset, ItModel } from "../demo/data/it-types";
import type { RequestTypeId } from "../demo/data/signing-types";
import type { DemoData } from "../demo/data/types";
import type { ItEvent, ItSlice, ItStatus } from "../demo/it-state";
import { hrefOf } from "../demo/route";
import type { DemoState, Role } from "../demo/state";
import { personFor } from "../demo/time-off";
import { askRows, type AskRow } from "../asks/model";
import { codePrefix } from "../tenant/workforce";

/**
 * IT requests, pure: what state a request is in, who it waits for,
 * the stock left after reservations, the equipment people hold and the
 * notes the bell shows. Everything is worked out from the request
 * catalogue (catAsks, askMarks) and the IT log (it-state.ts), so a step
 * taken anywhere shows everywhere.
 */

export const IT_REQUEST_TYPES: readonly RequestTypeId[] = ["it-equipment",
  "it-replace", "it-software", "it-access", "it-fault", "it-other"];

export const isItType = (t: string): boolean =>
  (IT_REQUEST_TYPES as readonly string[]).includes(t);

type S = Pick<DemoState, "role" | "catAsks" | "askMarks" | "itLog" |
  "hideAmounts">;

export type ItView = ItStatus | "returned" | "withdrawn";

export const STATUS_TEXT: Record<ItView, string> = {
  "waiting-signoff": "Waiting for sign-off",
  "ready-to-order": "Ready to order", ordered: "Ordered",
  "ready-to-collect": "Ready to collect", delivered: "Delivered",
  declined: "Declined", returned: "Returned with a comment",
  withdrawn: "Withdrawn" };

/** The steps a requester sees, in order (Declined stands apart). */
export const STATUS_STEPS: readonly ItStatus[] = ["waiting-signoff",
  "ready-to-order", "ordered", "ready-to-collect", "delivered"];

export const TONE: Record<ItView, "warn" | "ok" | "stop" | "neutral"> = {
  "waiting-signoff": "warn", "ready-to-order": "warn", ordered: "warn",
  "ready-to-collect": "ok", delivered: "ok", declined: "stop",
  returned: "warn", withdrawn: "neutral" };

export interface ItRow extends AskRow {
  view: ItView;
  /** "Ordered, expected 3 November 2026"; the status in words. */
  viewText: string;
  model: ItModel | undefined;
  /** Fils (0 when nothing is priced). */
  cost: bigint;
  costClass: CostClass | null;
  hardware: boolean;
  /** The technician: the latest choice, else the suggested one. */
  techId: string;
  techSuggested: boolean;
  expected: string | null;
  reason: string | null;
  device: Extract<ItEvent, { kind: "device" }> | null;
  /** The request is at IT's step (or past it). */
  atIt: boolean;
  /** Stock is held for it (hardware, at IT, not yet given). */
  reserved: boolean;
}

const LONG = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

/** "3 November 2026" from an ISO date. */
export const longDay = (iso: string): string => `${Number(iso.slice(8,
  10))} ${LONG[Number(iso.slice(5, 7)) - 1] ?? ""} ${iso.slice(0, 4)}`;

const isItRole = (r: string): boolean => r === "it" || r === "it-officer";

/** The held asset a replace request names ("ZB-LAP-1003 · Nimbus..."). */
const tagOf = (held: string | undefined): string | null =>
  held === undefined || !held.startsWith(`${codePrefix()}-`) ? null
    : held.split(" ")[0]!;

export function modelFor(d: DemoData, s: S, a: AskRow): ItModel | undefined {
  const c = a.choices;
  if (a.type === "it-equipment") return d.it.modelNamed(c.model ?? "");
  if (a.type === "it-replace") {
    const tag = tagOf(c.held);
    const asset = tag === null ? undefined : assetsAll(d, s).find((x) =>
      x.tag === tag);
    return asset === undefined ? undefined : d.it.modelOf(asset.modelId);
  }
  return undefined;
}

const last = <K extends ItEvent["kind"]>(log: readonly ItEvent[],
  askId: string, kind: K): Extract<ItEvent, { kind: K }> | null =>
  ([...log].reverse().find((e) => e.askId === askId && e.kind === kind) ??
    null) as Extract<ItEvent, { kind: K }> | null;

/** Every IT request, newest first, with its status worked out. */
export function itRows(d: DemoData, s: S): ItRow[] {
  const all = askRows(s).filter((a) => isItType(a.type));
  const oldest = [...all].reverse();
  const rows = all.map((a): ItRow => {
    const p = a.progress;
    const st = last(s.itLog, a.id, "status");
    const dev = last(s.itLog, a.id, "device");
    const atIt = p.state === "ready" || (p.state === "waiting" &&
      isItRole(p.current!.role));
    const view: ItView = p.state === "declined" ? "declined"
      : p.state === "withdrawn" ? "withdrawn"
        : p.state === "returned" ? "returned"
          : p.state === "ready" ? "delivered"
            : !atIt ? "waiting-signoff" : (st?.status ?? "ready-to-order");
    const model = modelFor(d, s, a);
    const cost = a.type === "it-equipment" || a.type === "it-software"
      ? d.it.costOf(a.choices) : 0n;
    const tech = last(s.itLog, a.id, "tech");
    const idx = oldest.findIndex((x) => x.id === a.id);
    const team = d.it.team;
    const expected = st?.expected ?? null;
    return { ...a, view, model, cost,
      viewText: view === "ordered" && expected !== null
        ? `Ordered, expected ${longDay(expected)}` : STATUS_TEXT[view],
      costClass: cost > 0n ? d.it.classOf(cost) : null,
      hardware: model !== undefined,
      techId: tech?.techId ?? team[idx % team.length]!.id,
      techSuggested: tech === null, expected,
      reason: st?.reason ?? (p.state === "declined"
        ? p.last?.comment ?? null : null),
      device: dev, atIt, reserved: false };
  });
  return reserveStock(d, rows);
}

/**
 * Stock is reserved automatically: each hardware request at IT's step
 * and not yet given a device holds one unit while the shelf has one
 * left over the seeded reservations, oldest request first.
 */
function reserveStock(d: DemoData, rows: ItRow[]): ItRow[] {
  const left = new Map(d.it.stock.map((x) => [x.itemId,
    x.inStock - x.reserved]));
  const used = new Map<string, number>();
  return [...rows].reverse().map((r) => {
    const open = r.model !== undefined && r.atIt && r.device === null &&
      r.view !== "delivered" && r.view !== "declined";
    if (!open) return r;
    const id = r.model!.id;
    const n = used.get(id) ?? 0;
    used.set(id, n + 1);
    return (left.get(id) ?? 0) - n > 0 ? { ...r, reserved: true } : r;
  }).reverse();
}

export const itRowById = (d: DemoData, s: S, id: string): ItRow | null =>
  itRows(d, s).find((r) => r.id === id) ?? null;

/* ----------------------------- stock ----------------------------- */

export interface StockRow {
  itemId: string;
  name: string;
  kind: string;
  costClass: CostClass;
  inStock: number;
  /** Seeded holds plus the automatic ones. */
  reserved: number;
  /** In stock less reserved. */
  available: number;
  reorderLevel: number;
  low: boolean;
  cost: bigint;
}

export function stockRows(d: DemoData, s: S): StockRow[] {
  const rows = itRows(d, s);
  return d.it.stock.map((x) => {
    const m = d.it.modelOf(x.itemId)!;
    const given = s.itLog.filter((e) => e.kind === "device" &&
      e.modelId === x.itemId).length;
    const got = s.itLog.reduce((n, e) => e.kind === "restock" &&
      e.modelId === x.itemId ? n + e.qty : n, 0);
    const auto = rows.filter((r) => r.reserved && r.model?.id === x.itemId)
      .length;
    const inStock = x.inStock - given + got;
    const reserved = x.reserved + auto;
    return { itemId: x.itemId, name: m.name,
      kind: d.it.kindText[m.kind], costClass: m.costClass, inStock,
      reserved, available: Math.max(0, inStock - reserved),
      reorderLevel: x.reorderLevel, low: inStock <= x.reorderLevel,
      cost: m.cost };
  });
}

export const lowStock = (d: DemoData, s: S): StockRow[] =>
  stockRows(d, s).filter((x) => x.low);

/* ---------------------------- equipment --------------------------- */

export interface HeldAsset extends ItAsset {
  model: ItModel;
  /** "since" in years, to the demo's today. */
  years: number;
  old: boolean;
  returned: boolean;
  /** The request that gave it, when it came from one. */
  askId: string | null;
}

const yearsBetween = (from: string, to: string): number =>
  (Date.parse(to) - Date.parse(from)) / (365.25 * 86400000);

function assetsAll(d: DemoData, s: Pick<S, "catAsks" | "itLog">)
  : HeldAsset[] {
  const on = d.signing.asOf;
  const made = s.itLog.flatMap((e): HeldAsset[] => {
    if (e.kind !== "device") return [];
    const ask = s.catAsks.find((a) => a.id === e.askId);
    const model = d.it.modelOf(e.modelId);
    if (ask === undefined || model === undefined) return [];
    return [{ tag: e.tag, serial: e.serial, modelId: e.modelId,
      employeeId: ask.employeeId, since: e.on, model, years: 0,
      old: false, returned: false, askId: e.askId }];
  });
  const seeded = d.it.assets.flatMap((a): HeldAsset[] => {
    const model = d.it.modelOf(a.modelId);
    return model === undefined ? [] : [{ ...a, model, years: 0,
      old: false, returned: false, askId: null }];
  });
  const gone = new Set(s.itLog.flatMap((e) => e.kind === "return"
    ? [e.tag] : []));
  return [...seeded, ...made].map((a) => {
    const years = yearsBetween(a.since, on);
    return { ...a, years, old: years >= d.it.oldAfterYears &&
      a.model.kind === "laptop", returned: gone.has(a.tag) };
  });
}

/** Every asset, held or returned. */
export const allAssets = (d: DemoData, s: S): HeldAsset[] =>
  assetsAll(d, s);

/** What a person holds now (returned items leave the list). */
export const assetsOf = (d: DemoData, s: S, employeeId: string)
  : HeldAsset[] => assetsAll(d, s).filter((a) =>
  a.employeeId === employeeId && !a.returned);

/** The next free asset tag and a serial for a model. */
export function nextDevice(d: DemoData, s: S, modelId: string)
  : { tag: string; serial: string } {
  const m = d.it.modelOf(modelId)!;
  const code = d.it.kindCode[m.kind];
  const all = assetsAll(d, s).filter((a) => a.tag.startsWith(
    `${codePrefix()}-${code}-`));
  const n = Math.max(1999, ...all.map((a) => Number(a.tag.slice(-4)))) + 1;
  return { tag: `${codePrefix()}-${code}-${String(n).padStart(4, "0")}`,
    serial: `ZS-${modelId.toUpperCase()}-${200000 + n * 7}` };
}

/** What an old or faulty device suggests: the same model, new. */
export function replacements(d: DemoData, s: S, employeeId: string)
  : HeldAsset[] {
  return assetsOf(d, s, employeeId).filter((a) => a.old);
}

/** "ZB-LAP-1003 · Nimbus 14 standard laptop", as the form lists it. */
export const heldLabel = (a: HeldAsset): string =>
  `${a.tag} · ${a.model.name}`;

/* ------------------------------ counts ---------------------------- */

/** "For IT": requests at IT's step to act on, plus items below their
 * reorder level. Never part of "Waiting for a decision". */
export function forItCount(d: DemoData, s: S): number {
  const open = itRows(d, s).filter((r) => r.atIt && r.view !== "delivered"
    && r.view !== "declined").length;
  return open + lowStock(d, s).length;
}

/* ------------------------- people and routes ---------------------- */

export const ownerOf = (d: DemoData, r: ItRow): { id: string;
  name: string; text: string } => {
  const cur = r.progress.current;
  const id = cur?.personId ?? d.people.personas().itId;
  return { id, name: d.people.person(id)?.name.en ?? id,
    text: cur === null ? "IT manager" : cur.roleText };
};

/** Where a request opens for this role. */
export function itHref(role: Role, id: string): string {
  return role === "it" || role === "hr" || role === "gm"
    ? hrefOf("it", "requests", id) : hrefOf("me", "ask", id);
}

/** Who is reminded: the signer waiting, else the IT manager. */
export const remindTarget = (d: DemoData, r: ItRow): string =>
  r.progress.current?.personId ?? d.people.personas().itId;

/** Who it goes up to: the stand-in of a waiting signer, else the GM. */
export function escalateTarget(d: DemoData, r: ItRow): string {
  const cur = r.progress.current;
  if (cur !== null && !r.atIt && cur.delegateId !== null) {
    return cur.delegateId;
  }
  return d.people.personas().gmId;
}

/** The working day after which a waiting step is reminded (ISO). */
export function reminderOn(r: ItRow): string | null {
  const cur = r.progress.current;
  if (cur === null) return null;
  const since = r.progress.marks.at(-1)?.on ?? r.sentOn;
  const t = Date.parse(since) + cur.turnaroundDays * 86400000;
  return new Date(t).toISOString().slice(0, 10);
}

/* ----------------------------- history ---------------------------- */

export interface HistoryLine { on: string; rank: number; text: string }

const VERB: Record<string, string> = { signed: "signed off",
  returned: "returned it", declined: "declined it",
  resent: "sent it again", withdrawn: "withdrew it" };

export function historyOf(d: DemoData, s: S, r: ItRow): HistoryLine[] {
  const nm = (id: string): string => d.people.person(id)?.name.en ?? id;
  const team = (id: string): string => d.it.team.find((t) => t.id === id)
    ?.name ?? id;
  const out: HistoryLine[] = [{ on: r.sentOn, rank: 0,
    text: `${nm(r.by)} sent the request.` }];
  for (const m of r.progress.marks) {
    const itStep = r.chain.find((c) => c.order === m.order);
    out.push({ on: m.on, rank: itStep !== undefined &&
      isItRole(itStep.role) ? 3 : 1, text: `${m.name} ${VERB[m.verdict]}` +
      `${m.order > 0 ? `, step ${m.order}` : ""}` +
      `${m.comment === null ? "" : `: ${m.comment}`}.` });
  }
  for (const e of s.itLog.filter((x) => x.askId === r.id)) {
    const who = nm(e.by);
    const text = e.kind === "status"
      ? `${who} set the status to ${STATUS_TEXT[e.status].toLowerCase()}` +
        `${e.expected === null ? "" : `, expected ${longDay(e.expected)}`}` +
        `${e.reason === null ? "" : `: ${e.reason}`}.`
      : e.kind === "tech" ? `${who} gave it to ${team(e.techId)}.`
        : e.kind === "device" ? `${e.auto ? "The system" : who} gave ` +
          `${e.tag} (serial ${e.serial}) and made the asset record.`
          : e.kind === "note" ? `${who} added a note: ${e.text}`
            : e.kind === "remind" ? `${who} reminded ${nm(e.toId)}.`
              : e.kind === "escalate" ? `${who} escalated it to ` +
                `${nm(e.toId)}.`
                : e.kind === "return" ? `${e.tag} was returned.`
                  : "";
    if (text !== "") out.push({ on: e.on, rank: 2, text });
  }
  return out.sort((a, b) => a.on.localeCompare(b.on) || a.rank - b.rank);
}

/* ------------------------------ notes ----------------------------- */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];

const note = (me: string, id: string, title: string, body: string,
  on: string, href: string): HomeNotification & { href: string } => ({
  id, assigneeId: me, title, body, read: false, level: "info",
  createdOn: { iso: on, display: `${Number(on.slice(8))} ${
    MONTHS[Number(on.slice(5, 7)) - 1] ?? ""}` },
  agoText: "Today", source: { kind: "request", id }, target: href, href });

/**
 * The bell: the requester as the request moves, the signer whose step
 * waits, the IT manager for each request at their step and for each
 * item below its reorder level, and anyone reminded or escalated to.
 */
export function itNotes(d: DemoData, s: S)
  : (HomeNotification & { href: string })[] {
  const me = personFor(d, s.role);
  const out: (HomeNotification & { href: string })[] = [];
  const nm = (id: string): string => d.people.person(id)?.name.en ?? id;
  const on = d.signing.asOf;
  for (const r of itRows(d, s)) {
    const href = itHref(s.role, r.id);
    const what = r.name.toLowerCase();
    if (r.employeeId === me) {
      for (const e of s.itLog) {
        if (e.askId !== r.id || e.kind !== "status" ||
          e.status === "ready-to-order" || e.status === "delivered" ||
          e.status === "declined") continue;
        out.push(note(me, `it-note:${e.seq}`, `Your ${what}: ${
          STATUS_TEXT[e.status].toLowerCase()}`, e.reason ??
          (e.expected === null ? "" : `Expected ${longDay(e.expected)}.`), e.on,
        href));
      }
    }
    const cur = r.progress.current;
    if (cur !== null && cur.personId === me && r.view !== "withdrawn") {
      out.push(note(me, `it-wait:${r.id}:${cur.order}:${
        r.progress.marks.length}`, r.atIt
        ? `New IT request: ${r.name}, ${nm(r.employeeId)}`
        : `${nm(r.employeeId)} asks for ${what}`, r.atIt
        ? "At your step: reserve, order or give it out."
        : "Waiting for your sign-off.", r.progress.marks.at(-1)?.on ??
        r.sentOn, href));
    }
    for (const e of s.itLog) {
      if (e.askId !== r.id) continue;
      if ((e.kind === "remind" || e.kind === "escalate") &&
        e.toId === me) {
        out.push(note(me, `it-nudge:${e.seq}`, e.kind === "remind"
          ? `Reminder: ${r.name}, ${nm(r.employeeId)}`
          : `Escalated to you: ${r.name}, ${nm(r.employeeId)}`,
        `From ${nm(e.by)}.`, e.on, href));
      }
    }
    const due = reminderOn(r);
    if (cur !== null && cur.personId === me && due !== null && due <= on) {
      out.push(note(me, `it-auto:${r.id}:${r.progress.marks.length}`,
        `Reminder: ${r.name}, ${nm(r.employeeId)}`,
        "Waiting longer than its time.", due, href));
    }
  }
  if (s.role === "it") {
    for (const x of lowStock(d, s)) {
      out.push(note(me, `it-low:${x.itemId}:${x.inStock}`,
        `Low stock: ${x.name}`, `${x.inStock} left, reorder at ${
          x.reorderLevel}.`, on, hrefOf("it", "stock")));
    }
  }
  return out;
}
