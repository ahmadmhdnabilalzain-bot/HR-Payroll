import type { Role } from "../../demo/state";

/**
 * Succession planning and talent pools (PER-023), pure. Everything a
 * person enters is one event in an append-only log; the picture (the
 * critical roles, their successors, the pools and their members) is
 * replayed from the seed and the events that were not taken back.
 * HR and the General manager only. It holds no pay.
 */
export type Readiness = "now" | "soon" | "later" | "emergency";
export type Risk = "low" | "medium" | "high";
export type Bench = "gap" | "thin" | "covered" | "strong";

export const READINESS: readonly Readiness[] = ["now", "soon", "later",
  "emergency"];
export const RISKS: readonly Risk[] = ["high", "medium", "low"];

/** Points each successor adds to a role's bench score. */
export const POINTS: Readonly<Record<Readiness, number>> = { now: 6,
  soon: 4, later: 2, emergency: 1 };

export interface Stamp {
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
}

/**
 * A step. The extras (impact and why; the development action and its
 * due date) are read only while the succession extras are on; a step
 * from before the extras carries none of them.
 */
export type Payload =
  | { kind: "mark"; jobKey: string; reason: string; risk: Risk;
    impact?: Risk; impactWhy?: string }
  | { kind: "edit"; jobKey: string; reason: string; risk: Risk;
    impact?: Risk; impactWhy?: string }
  | { kind: "unmark"; jobKey: string; reason: string }
  | { kind: "nominate"; jobKey: string; personId: string;
    readiness: Readiness; note: string; action?: string; due?: string }
  | { kind: "ready"; jobKey: string; personId: string;
    readiness: Readiness; note: string; action?: string; due?: string }
  | { kind: "withdraw"; jobKey: string; personId: string; reason: string }
  | { kind: "pool"; name: string; purpose: string }
  | { kind: "pool-close"; poolId: string }
  | { kind: "review"; poolId: string; due: string }
  | { kind: "add"; poolId: string; personId: string; reason: string }
  | { kind: "drop"; poolId: string; personId: string; reason: string };

export interface SuccEvent {
  id: string;
  stamp: Stamp;
  p: Payload;
  undone: boolean;
}

/**
 * The view types. The fields marked as extras (succext) are present
 * only while the succession extras are on; with them off the picture
 * is the one the succession pages had before (no extra keys at all).
 */
export interface CriticalRole {
  jobKey: string;
  /** Why the role is critical. */
  reason: string;
  /** Risk of vacancy: how likely the role is to fall empty. */
  risk: Risk;
  /** Extra: impact if lost, and why. */
  impact?: Risk;
  impactWhy?: string;
  stamp: Stamp;
}

export interface Successor {
  jobKey: string;
  personId: string;
  readiness: Readiness;
  note: string;
  /** Extra: the development action that gets them ready, and when. */
  action?: string;
  due?: string;
  /** Who nominated, and when. */
  stamp: Stamp;
}

export interface Pool {
  id: string;
  name: string;
  purpose: string;
  /** Extra: the next review date (ISO), or null while none is set. */
  review?: string | null;
  stamp: Stamp;
}

export interface Member {
  poolId: string;
  personId: string;
  reason: string;
  stamp: Stamp;
}

export interface View {
  roles: CriticalRole[];
  successors: Successor[];
  pools: Pool[];
  members: Member[];
}

export const EMPTY_VIEW: View = { roles: [], successors: [], pools: [],
  members: [] };

const has = (t: string): boolean => t.trim() !== "";

const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

/** A real calendar date written YYYY-MM-DD (checked without a Date). */
export function isIsoDate(t: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (m === null) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1) return false;
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return d <= (mo === 2 && leap ? 29 : DAYS[mo - 1]!);
}

/**
 * A review is overdue when its date is before the demo's today. Both
 * are ISO dates, so they compare as text. No date set is never overdue.
 */
export const isOverdue = (review: string | null, today: string): boolean =>
  review !== null && review < today;

/** The impact of a role; a role marked before the extras reads medium. */
export const impactOf = (r: CriticalRole): Risk => r.impact ?? "medium";

/**
 * Why a step cannot be taken against this picture, or null. `ext` is
 * the succession extras switch: off, the extra fields are not asked for
 * and a review step is refused.
 */
export function refusal(v: View, p: Payload, ext = true): string | null {
  const role = (k: string) => v.roles.find((r) => r.jobKey === k);
  const succ = (k: string, id: string) => v.successors.find((s) =>
    s.jobKey === k && s.personId === id);
  const pool = (id: string) => v.pools.find((x) => x.id === id);
  switch (p.kind) {
    case "mark":
      return role(p.jobKey) !== undefined ? "already-critical"
        : !has(p.reason) || (ext && !has(p.impactWhy ?? "")) ? "reason"
          : null;
    case "edit":
      return role(p.jobKey) === undefined ? "not-critical"
        : !has(p.reason) || (ext && !has(p.impactWhy ?? "")) ? "reason"
          : null;
    case "unmark":
      return role(p.jobKey) === undefined ? "not-critical"
        : !has(p.reason) ? "reason" : null;
    case "nominate":
      return role(p.jobKey) === undefined ? "not-critical"
        : succ(p.jobKey, p.personId) !== undefined ? "already-successor"
          : ext && !has(p.action ?? "") ? "action"
            : ext && !isIsoDate(p.due ?? "") ? "due" : null;
    case "ready": {
      const s = succ(p.jobKey, p.personId);
      return s === undefined ? "not-successor"
        : ext && !has(p.action ?? "") ? "action"
          : ext && !isIsoDate(p.due ?? "") ? "due"
            : s.readiness === p.readiness && s.note === p.note &&
              (!ext || ((s.action ?? "") === (p.action ?? "") &&
                (s.due ?? "") === (p.due ?? "")))
              ? "no-change" : null;
    }
    case "withdraw":
      return succ(p.jobKey, p.personId) === undefined ? "not-successor"
        : !has(p.reason) ? "reason" : null;
    case "pool":
      return !has(p.name) ? "name" : v.pools.some((x) =>
        x.name.trim().toLowerCase() === p.name.trim().toLowerCase())
        ? "pool-exists" : null;
    case "pool-close":
      return pool(p.poolId) === undefined ? "no-pool" : null;
    case "review":
      return !ext ? "off" : pool(p.poolId) === undefined ? "no-pool"
        : !isIsoDate(p.due) ? "due" : null;
    case "add":
      return pool(p.poolId) === undefined ? "no-pool"
        : v.members.some((m) => m.poolId === p.poolId &&
          m.personId === p.personId) ? "already-member" : null;
    case "drop":
      return !v.members.some((m) => m.poolId === p.poolId &&
        m.personId === p.personId) ? "not-member"
        : !has(p.reason) ? "reason" : null;
  }
}

/** One step applied; a step that no longer fits changes nothing. */
export function apply(v: View, e: SuccEvent, ext = true): View {
  const p = e.p;
  if (refusal(v, p, ext) !== null) return v;
  switch (p.kind) {
    case "mark":
      return { ...v, roles: [...v.roles, { jobKey: p.jobKey,
        reason: p.reason, risk: p.risk, stamp: e.stamp,
        ...(ext ? { impact: p.impact ?? "medium",
          impactWhy: p.impactWhy ?? "" } : {}) }] };
    case "edit":
      return { ...v, roles: v.roles.map((r) => r.jobKey === p.jobKey
        ? { ...r, reason: p.reason, risk: p.risk,
          ...(ext ? { impact: p.impact ?? "medium",
            impactWhy: p.impactWhy ?? "" } : {}) }
        : r) };
    case "unmark":
      return { ...v, roles: v.roles.filter((r) => r.jobKey !== p.jobKey) };
    case "nominate":
      return { ...v, successors: [...v.successors, { jobKey: p.jobKey,
        personId: p.personId, readiness: p.readiness, note: p.note,
        stamp: e.stamp,
        ...(ext ? { action: p.action ?? "", due: p.due ?? "" } : {}) }] };
    case "ready":
      return { ...v, successors: v.successors.map((s) =>
        s.jobKey === p.jobKey && s.personId === p.personId
          ? { ...s, readiness: p.readiness, note: p.note,
            ...(ext ? { action: p.action ?? "", due: p.due ?? "" } : {}) }
          : s) };
    case "withdraw":
      return { ...v, successors: v.successors.filter((s) =>
        !(s.jobKey === p.jobKey && s.personId === p.personId)) };
    case "pool":
      return { ...v, pools: [...v.pools, { id: e.id, name: p.name.trim(),
        purpose: p.purpose, stamp: e.stamp,
        ...(ext ? { review: null } : {}) }] };
    case "pool-close":
      return { ...v, pools: v.pools.filter((x) => x.id !== p.poolId),
        members: v.members.filter((m) => m.poolId !== p.poolId) };
    case "review":
      return { ...v, pools: v.pools.map((x) => x.id === p.poolId
        ? { ...x, review: p.due } : x) };
    case "add":
      return { ...v, members: [...v.members, { poolId: p.poolId,
        personId: p.personId, reason: p.reason, stamp: e.stamp }] };
    case "drop":
      return { ...v, members: v.members.filter((m) =>
        !(m.poolId === p.poolId && m.personId === p.personId)) };
  }
}

/**
 * The picture: the seed, then the log oldest first, minus undone. With
 * the extras off (ext false) the extra fields are never set.
 */
export function replay(seed: readonly SuccEvent[],
  log: readonly SuccEvent[], ext = true): View {
  return [...seed, ...[...log].reverse().filter((e) => !e.undone)]
    .reduce((v, e) => apply(v, e, ext), EMPTY_VIEW);
}

export type Counts = Record<Readiness, number>;

export function countsOf(v: View, jobKey: string): Counts {
  const c: Counts = { now: 0, soon: 0, later: 0, emergency: 0 };
  for (const s of v.successors) if (s.jobKey === jobKey) c[s.readiness]++;
  return c;
}

export type RuleHit = "none" | "two-now" | "now-and-soon" | "one-now" |
  "two-soon" | "weak";

export interface Strength {
  level: Bench;
  score: number;
  rule: RuleHit;
  counts: Counts;
}

/**
 * The bench rule. Gap: nobody named. Thin: somebody named but nobody
 * ready now and fewer than two ready in 1 to 2 years (later, or
 * emergency cover only). Covered: one ready now, or two ready in 1 to 2
 * years. Strong: two ready now, or one ready now and one ready in 1 to 2
 * years. The score is the points (POINTS) summed, shown for the working.
 */
export function strengthOf(c: Counts): Strength {
  const score = READINESS.reduce((n, r) => n + c[r] * POINTS[r], 0);
  const total = c.now + c.soon + c.later + c.emergency;
  const rule: RuleHit = total === 0 ? "none" : c.now >= 2 ? "two-now"
    : c.now === 1 && c.soon >= 1 ? "now-and-soon" : c.now === 1
      ? "one-now" : c.soon >= 2 ? "two-soon" : "weak";
  const level: Bench = rule === "none" ? "gap"
    : rule === "two-now" || rule === "now-and-soon" ? "strong"
      : rule === "weak" ? "thin" : "covered";
  return { level, score, rule, counts: c };
}

const ORDER: Record<Bench, number> = { gap: 0, thin: 1, covered: 2,
  strong: 3 };
const RISK_ORDER: Record<Risk, number> = { high: 0, medium: 1, low: 2 };

export interface RoleRow {
  role: CriticalRole;
  strength: Strength;
}

/** One department's critical roles, counted by bench band. */
export interface DeptBench {
  key: string;
  label: string;
  roles: number;
  gap: number;
  thin: number;
  covered: number;
  strong: number;
}

/**
 * Group the roles by department (by key, shown by label): how many are
 * critical and how many sit in each bench band. Sorted by label.
 */
export function benchByDept(rows: readonly { key: string; label: string;
  level: Bench }[]): DeptBench[] {
  const by = new Map<string, DeptBench>();
  for (const r of rows) {
    const x = by.get(r.key) ?? { key: r.key, label: r.label, roles: 0,
      gap: 0, thin: 0, covered: 0, strong: 0 };
    x.roles += 1;
    x[r.level] += 1;
    by.set(r.key, x);
  }
  return [...by.values()].sort((a, b) => a.label.localeCompare(b.label));
}

/** Critical roles with their strength, gaps first, then by risk. */
export function roleRows(v: View): RoleRow[] {
  return v.roles.map((role) => ({ role,
    strength: strengthOf(countsOf(v, role.jobKey)) }))
    .sort((a, b) => ORDER[a.strength.level] - ORDER[b.strength.level] ||
      RISK_ORDER[a.role.risk] - RISK_ORDER[b.role.risk] ||
      a.role.jobKey.localeCompare(b.role.jobKey));
}

/** What the person view reads: the roles and pools of one person. */
export function personView(v: View, personId: string) {
  return {
    successorOf: v.successors.filter((s) => s.personId === personId &&
      v.roles.some((r) => r.jobKey === s.jobKey)),
    pools: v.members.filter((m) => m.personId === personId).flatMap((m) => {
      const pool = v.pools.find((x) => x.id === m.poolId);
      return pool === undefined ? [] : [{ pool, member: m }];
    }),
  };
}

/** Succession is for HR and the General manager only. */
export const maySucc = (role: Role): boolean => role === "hr" ||
  role === "gm";
