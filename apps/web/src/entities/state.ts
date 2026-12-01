import { GROUP_EMPLOYEES, SAMPLE_RATES, entityOf } from "./data";
import { rechargeJournals, whyNotRecharge, type RechargeInput } from "./ic";
import { NoRate, allRates, parseRate } from "./money";
import { entityPay, payJournals, placeOf } from "./pay";
import {
  MAIN_ENTITY,
  isCcy,
  type Ccy,
  type EntitiesSlice,
  type EntitiesState,
  type Letterhead,
  type MonthlyPay,
  type PayCalendar,
  type RateRow,
} from "./types";

/**
 * The reducer for the group (multi-entity, multi-currency). Every
 * refusal returns the state as it was, so no audit line is written for
 * it. The log is append only: a rate is corrected by a newer row or
 * voided with a reason (the row stays), a move is put right by a move
 * back, a posted journal is never edited. Nothing is read or changed
 * while "Group view" is off, except the switch itself.
 */
export type EntitiesAction =
  | { type: "ent-view"; on: boolean; by: string }
  | { type: "ent-scope"; seat: string; entityId: string | null;
    by: string }
  | { type: "ent-active"; id: string }
  | { type: "ent-rate-add"; ccy: string; date: string; rate: string;
    source: string; by: string; on: string }
  | { type: "ent-rate-void"; id: string; reason: string; by: string;
    on: string }
  | { type: "ent-profile-save"; entityId: string; letterhead: Letterhead;
    calendar: PayCalendar; by: string; on: string }
  | { type: "ent-move"; personId: string; to: string; effective: string;
    reason: string; costCentre: string; pay: MonthlyPay | null;
    by: string; on: string }
  | { type: "ent-pay-set"; personId: string; from: string;
    pay: MonthlyPay; reason: string; by: string; on: string }
  | { type: "ent-pay-post"; entityId: string; month: string; by: string;
    on: string }
  | { type: "ent-recharge"; input: RechargeInput; by: string; on: string };

export const ENTITIES_ACTIONS = ["ent-view", "ent-scope", "ent-active",
  "ent-rate-add",
  "ent-rate-void", "ent-profile-save", "ent-move", "ent-pay-set",
  "ent-pay-post", "ent-recharge"] as const;

export const ENTITIES_INITIAL: EntitiesSlice = { entities: {
  groupView: false, active: MAIN_ENTITY, rates: [], voids: [],
  moves: [], recharges: [], posts: [], payChanges: [], edits: [],
  scopes: {}, seq: SAMPLE_RATES.length + 1 } };

/** The seats a Group-view limit can be set on: the money seats. HR and
 * the General manager are the office and always see the whole group. */
export const SCOPED_SEATS = ["finance_officer", "accountant"] as const;
export const isScopedSeat = (seat: string): boolean =>
  (SCOPED_SEATS as readonly string[]).includes(seat);

/** The one entity a seat is limited to, or null when it sees the group. */
export function scopeOf(s: { role: string; seatGrants: readonly string[];
  entities: { scopes: Record<string, string> } }): string | null {
  if (s.role === "hr" || s.role === "gm") return null;
  for (const seat of SCOPED_SEATS) {
    const e = s.entities.scopes[seat];
    if (e !== undefined && s.seatGrants.includes(seat)) return e;
  }
  return null;
}

/** True when an action would reach outside the viewer's entity. */
function outsideScope(scope: string, a: EntitiesAction): boolean {
  switch (a.type) {
    case "ent-active": return a.id !== scope;
    case "ent-profile-save": return a.entityId !== scope;
    case "ent-pay-post": return a.entityId !== scope;
    case "ent-pay-set": {
      const g = GROUP_EMPLOYEES.find((x) => x.id === a.personId);
      return (g?.entityId ?? MAIN_ENTITY) !== scope;
    }
    case "ent-recharge": return a.input.from !== scope &&
      a.input.to !== scope;
    default: return false;
  }
}

type Host = EntitiesSlice & { role: string; readOnly: boolean;
  seatGrants: readonly string[] };

/** Who may change the group: HR and the General manager, and for the
 * money actions the Finance officer and the Accountant. Never the IT
 * manager, never the chairman's read-only board. */
export function mayChange(s: Pick<Host, "role" | "readOnly" | "seatGrants">,
  money: boolean): boolean {
  if (s.readOnly || s.role === "it") return false;
  if (s.role === "hr" || s.role === "gm") return true;
  return money && (s.seatGrants.includes("finance_officer") ||
    s.seatGrants.includes("accountant"));
}

/** Who may look at the group at all (an employee sees none of it). */
export function maySee(s: Pick<Host, "role" | "readOnly" | "seatGrants">)
  : boolean {
  if (s.role === "it") return false;
  if (s.readOnly || s.role === "hr" || s.role === "gm") return true;
  return s.seatGrants.includes("finance_officer") ||
    s.seatGrants.includes("accountant");
}

const clean = (v: string, max: number): string =>
  v.replace(/\s+/g, " ").trim().slice(0, max);
const isDate = (v: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(v);

const put = <S extends Host>(s: S, e: Partial<EntitiesState>): S =>
  ({ ...s, entities: { ...s.entities, ...e } });

const id = (p: string, n: number): string =>
  `${p}-${String(n).padStart(4, "0")}`;

/** Why a rate row cannot be added, or null. */
export function whyNotRate(ccy: string, date: string, rate: string,
  source: string): string | null {
  if (!isCcy(ccy) || ccy === "AED") return "e.err.ccy";
  if (!isDate(date)) return "e.err.rateDate";
  if (parseRate(rate) === null) return "e.err.rateFmt";
  if (clean(source, 120).length < 3) return "e.err.rateSource";
  return null;
}

/** Why a move cannot be recorded, or null. */
export function whyNotMove(s: EntitiesState, personId: string, to: string,
  effective: string, reason: string, costCentre: string,
  pay: MonthlyPay | null): string | null {
  const g = GROUP_EMPLOYEES.find((x) => x.id === personId);
  const home = g?.entityId ?? MAIN_ENTITY;
  const target = entityOf(to);
  if (target === undefined) return "e.err.moveTo";
  if (!isDate(effective)) return "e.err.moveDate";
  const from = placeOf(s, personId, home, g?.costCentre ?? "",
    effective).entityId;
  if (from === to) return "e.err.moveSame";
  if (clean(reason, 200).length < 3) return "e.err.moveWhy";
  if (!target.costCentres.some((c) => c.code === costCentre)) {
    return "e.err.moveCc";
  }
  if (g === undefined && to !== MAIN_ENTITY && pay === null) {
    return "e.err.movePay";
  }
  if (pay !== null && (pay.basic <= 0n || pay.housing < 0n ||
    pay.transport < 0n || !isCcy(pay.ccy))) return "e.err.payLines";
  return null;
}

/** Why a month of pay cannot be posted, or null. */
export function whyNotPost(s: EntitiesState, entityId: string,
  month: string): string | null {
  if (entityId === MAIN_ENTITY || entityOf(entityId) === undefined) {
    return "e.err.postHome";
  }
  if (s.posts.some((p) => p.entityId === entityId && p.month === month)) {
    return "e.err.postDone";
  }
  try {
    const p = entityPay(s, entityId, month);
    return p.lines.length === 0 ? "e.err.postNone" : null;
  } catch (e) {
    if (e instanceof NoRate) {
      return `e.err.postRate|${e.ccy}|${e.date}`;
    }
    throw e;
  }
}

export function reduceEntities<S extends Host>(s: S, a: EntitiesAction): S {
  const e = s.entities;
  if (a.type === "ent-view") {
    return mayChange(s, false) ? put(s, { groupView: a.on,
      active: MAIN_ENTITY }) : s;
  }
  if (!e.groupView || !maySee(s)) return s;
  const scope = scopeOf(s);
  if (scope !== null && outsideScope(scope, a)) return s;
  switch (a.type) {
    case "ent-scope": {
      if (!mayChange(s, false) || !isScopedSeat(a.seat) ||
        (a.entityId !== null && entityOf(a.entityId) === undefined)) {
        return s;
      }
      const scopes = { ...e.scopes };
      if (a.entityId === null) delete scopes[a.seat];
      else scopes[a.seat] = a.entityId;
      return put(s, { scopes });
    }
    case "ent-active":
      return a.id === "all" || entityOf(a.id) !== undefined
        ? put(s, { active: a.id }) : s;
    case "ent-rate-add": {
      if (!mayChange(s, true) ||
        whyNotRate(a.ccy, a.date, a.rate, a.source) !== null) return s;
      const row: RateRow = { id: id("RT", e.seq), ccy: a.ccy as Ccy,
        date: a.date, rateMicro: parseRate(a.rate)!,
        source: clean(a.source, 120), by: a.by, on: a.on, sample: false,
        voided: null };
      return put(s, { rates: [...e.rates, row], seq: e.seq + 1 });
    }
    case "ent-rate-void": {
      const r = allRates(e).find((x) => x.id === a.id);
      const reason = clean(a.reason, 200);
      if (!mayChange(s, true) || r === undefined || r.voided !== null ||
        reason.length < 3) return s;
      return put(s, { voids: [...e.voids, { id: a.id, by: a.by,
        on: a.on, reason }] });
    }
    case "ent-profile-save": {
      const base = entityOf(a.entityId);
      const { cutOffDay: c, payDay: p } = a.calendar;
      if (!mayChange(s, false) || base === undefined || c < 1 || c > 28 ||
        p < 1 || p > 28) return s;
      return put(s, { edits: [...e.edits, { seq: e.seq, entityId:
        a.entityId, letterhead: a.letterhead, calendar: a.calendar,
        by: a.by, on: a.on }], seq: e.seq + 1 });
    }
    case "ent-move": {
      if (!mayChange(s, false) || whyNotMove(e, a.personId, a.to,
        a.effective, a.reason, a.costCentre, a.pay) !== null) return s;
      const g = GROUP_EMPLOYEES.find((x) => x.id === a.personId);
      const from = placeOf(e, a.personId, g?.entityId ?? MAIN_ENTITY,
        g?.costCentre ?? "", a.effective).entityId;
      return put(s, { moves: [...e.moves, { id: id("MV", e.seq),
        personId: a.personId, from, to: a.to, effective: a.effective,
        reason: clean(a.reason, 200), costCentre: a.costCentre, pay: a.pay,
        by: a.by, on: a.on }], seq: e.seq + 1 });
    }
    case "ent-pay-set": {
      const reason = clean(a.reason, 200);
      if (!mayChange(s, true) || !isDate(a.from) || reason.length < 3 ||
        !isCcy(a.pay.ccy) || a.pay.basic <= 0n) return s;
      return put(s, { payChanges: [...e.payChanges, { id: id("PC", e.seq),
        personId: a.personId, from: a.from, pay: a.pay, reason,
        by: a.by, on: a.on }], seq: e.seq + 1 });
    }
    case "ent-pay-post": {
      if (!mayChange(s, true) ||
        whyNotPost(e, a.entityId, a.month) !== null) return s;
      const pid = id("GP", e.seq);
      const p = entityPay(e, a.entityId, a.month);
      return put(s, { posts: [...e.posts, { id: pid, entityId: a.entityId,
        month: a.month, by: a.by, on: a.on,
        journals: payJournals(e, p, pid), difference: p.difference }],
      seq: e.seq + 1 });
    }
    case "ent-recharge": {
      const i = { ...a.input, memo: clean(a.input.memo, 120) };
      if (!mayChange(s, true) || whyNotRecharge(i) !== null ||
        entityOf(i.from) === undefined || entityOf(i.to) === undefined ||
        !isCcy(i.ccy)) return s;
      let journals;
      try { journals = rechargeJournals(e, i, id("IC", e.seq)); } catch (x) {
        if (x instanceof NoRate) return s;
        throw x;
      }
      return put(s, { recharges: [...e.recharges, { id: id("IC", e.seq),
        ...i, by: a.by, on: a.on, journals }], seq: e.seq + 1 });
    }
  }
}
