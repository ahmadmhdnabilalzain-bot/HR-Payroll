import { DELEGATE_OF, SIGN_ROLE_TEXT, type SignRole }
  from "@payroll/demo-data";
import { addDays } from "@payroll/engine";

/**
 * People ideas (LEDGER 24n): delegating inside who-signs authority, and
 * empathetic mode. Pure: every rule is a function of the signing table,
 * the log in the slice and the demo's today. No health detail is ever
 * kept in a form the screens can show.
 */

/* ---------------------------------------------------------------- *
 * Slice
 * ---------------------------------------------------------------- */

export interface Delegation {
  seq: number;
  stepId: string;
  role: SignRole;
  to: string;
  /** Who held the step before (the table's holder or a past delegate). */
  from: string | null;
  by: string;
  on: string;
  /** The delegation this one replaced, so an undo puts it back. */
  replaced: Delegation | null;
}

export type CareKind = "bereavement" | "hospital" | "redundancy";

export interface CareEvent {
  seq: number;
  personId: string;
  /** Kept for the quiet window only; no screen shows it back. */
  kind: CareKind;
  on: string;
  by: string;
}

export interface UxPeopleSlice {
  uxPeople: {
    delegations: Delegation[];
    care: CareEvent[];
    /** Empathetic mode, per company. Default ON. */
    empathy: boolean;
    seq: number;
  };
}

export const UXPEOPLE_INITIAL: UxPeopleSlice = { uxPeople: {
  delegations: [], care: [], empathy: true, seq: 1 } };

/* ---------------------------------------------------------------- *
 * Delegation within the authority the chain already allows
 * ---------------------------------------------------------------- */

export interface StepLike {
  id: string;
  title: string;
  makerId: string;
  chain: readonly SignRole[];
}

export interface DelegateCtx {
  holderOf: (role: SignRole) => string | null;
  away: ReadonlySet<string>;
  gone: ReadonlySet<string>;
}

export type WhyNot = "not-in-chain" | "is-maker" | "already-holder" |
  "wrong-authority" | "role-elsewhere" | "away" | "gone" | "no-stand-in";

export type Check =
  | { ok: true; standIn: SignRole }
  | { ok: false; why: WhyNot; role: SignRole; standIn: SignRole;
    holder: string | null };

/**
 * May this person be put on this step? Only the stand-in the signing
 * table names for the step's role (DELEGATE_OF), the same rule the
 * routing page uses. Never the person who asked, never a role that
 * already signs another step of the same request, never someone on
 * leave or gone. Refusals say why.
 */
export function checkDelegation(step: StepLike, role: SignRole,
  personId: string, ctx: DelegateCtx, current: string | null): Check {
  const standIn = DELEGATE_OF[role];
  const no = (why: WhyNot): Check => ({ ok: false, why, role, standIn,
    holder: ctx.holderOf(standIn) });
  if (!step.chain.includes(role)) return no("not-in-chain");
  if (personId === current) return no("already-holder");
  if (personId === step.makerId) return no("is-maker");
  if (standIn === role) return no("no-stand-in");
  if (step.chain.some((r) => r === standIn)) return no("role-elsewhere");
  const holder = ctx.holderOf(standIn);
  if (holder === null) return no("no-stand-in");
  if (personId !== holder) return no("wrong-authority");
  if (ctx.gone.has(personId)) return no("gone");
  if (ctx.away.has(personId)) return no("away");
  return { ok: true, standIn };
}

/** The delegation in force for a step and role, if any. */
export const delegationOf = (s: Pick<UxPeopleSlice["uxPeople"],
  "delegations">, stepId: string, role: SignRole): Delegation | null =>
  s.delegations.find((x) => x.stepId === stepId && x.role === role) ??
  null;

/** Who signs a step now: the delegate, else the table's holder. */
export const holderNow = (s: Pick<UxPeopleSlice["uxPeople"],
  "delegations">, step: StepLike, role: SignRole, ctx: DelegateCtx)
  : string | null => delegationOf(s, step.id, role)?.to ??
  ctx.holderOf(role);

export const roleWord = (r: SignRole): string => SIGN_ROLE_TEXT[r];

/* ---------------------------------------------------------------- *
 * Empathetic mode
 * ---------------------------------------------------------------- */

/** Days celebrations stay quiet after a recorded event, by kind. */
export const QUIET_DAYS: Record<CareKind, number> = { bereavement: 30,
  hospital: 30, redundancy: 60 };

/** Moment kinds that celebrate. Probation end is only a date. */
export const CELEBRATORY: readonly string[] = ["birthday", "anniversary",
  "joined"];

export const quietUntil = (e: Pick<CareEvent, "on" | "kind">): string =>
  addDays(e.on, QUIET_DAYS[e.kind]);

/** Is this person's celebratory content held back today? */
export function isQuiet(s: Pick<UxPeopleSlice["uxPeople"], "care" |
  "empathy">, personId: string, asOf: string): boolean {
  return s.empathy && s.care.some((e) => e.personId === personId &&
    e.on <= asOf && asOf <= quietUntil(e));
}

/** Moments without the celebrations of people who are quiet. */
export function quietList<M extends { employeeId: string; kind: string }>(
  s: Pick<UxPeopleSlice["uxPeople"], "care" | "empathy">, asOf: string,
  moments: readonly M[]): M[] {
  return moments.filter((m) => !CELEBRATORY.includes(m.kind) ||
    !isQuiet(s, m.employeeId, asOf));
}

/** Thanks addressed to a person who is quiet are held back. */
export function quietKudos<K extends { to: string }>(
  s: Pick<UxPeopleSlice["uxPeople"], "care" | "empathy">, asOf: string,
  kudos: readonly K[]): K[] {
  return kudos.filter((k) => !isQuiet(s, k.to, asOf));
}

/** People whose celebrations are held back today (for HR's note). */
export function quietPeople(s: Pick<UxPeopleSlice["uxPeople"], "care" |
  "empathy">, asOf: string): { personId: string; until: string }[] {
  if (!s.empathy) return [];
  const out = new Map<string, string>();
  for (const e of s.care) {
    if (e.on > asOf || asOf > quietUntil(e)) continue;
    const prev = out.get(e.personId);
    const u = quietUntil(e);
    if (prev === undefined || prev < u) out.set(e.personId, u);
  }
  return [...out].map(([personId, until]) => ({ personId, until }));
}
