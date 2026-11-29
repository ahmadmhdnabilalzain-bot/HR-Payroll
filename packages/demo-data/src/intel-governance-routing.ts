import { DELEGATE_OF, SIGN_ROLE_TEXT, type SignRole } from "./wpf-signing";

/**
 * Idea 6 (spec 6): self-healing approval routing. Pure. A stalled step
 * goes to the next delegate INSIDE the who-signs authority: the role
 * the table names as that role's stand-in (`DELEGATE_OF`). Never the
 * maker. Never a role that already holds another step of the same
 * chain (that would merge two required levels). Never someone away or
 * gone. With no qualifying delegate the result is a PROPOSAL for the
 * owner, never a guess. It does not touch who may decide a live
 * approval: that stays with the approvals source.
 */

export type RouteTrigger = "away" | "left" | "late";

export const TRIGGER_WORD: Record<RouteTrigger, string> = {
  away: "is on leave", left: "has left the company",
  late: "has not acted within the service time" };

export interface RouteStep {
  id: string;
  title: string;
  /** The person who asked (the maker): never the delegate. */
  makerId: string;
  /** The roles that must sign, in order. */
  chain: readonly SignRole[];
  /** Which step waits now. */
  index: number;
  /** Hours the step has waited. */
  waitingHours: number;
}

export interface RouteCtx {
  /** Who holds a role for this step (the line manager is the maker's). */
  holderOf: (role: SignRole) => string | null;
  away: ReadonlySet<string>;
  gone: ReadonlySet<string>;
  slaHours: number;
}

export type RouteVerdict =
  | { kind: "ok"; holder: string | null }
  | { kind: "reroute"; from: string | null; to: string; toRole: SignRole;
    because: RouteTrigger; rule: string }
  | { kind: "proposal"; from: string | null; because: RouteTrigger;
    need: string };

/** The rule, in words, shown beside every result. */
export const ROUTE_RULE = "A step goes to the stand-in the signing table " +
  "names for that role. Never the person who asked. Never a role that " +
  "already signs another step of the same request. Never someone on " +
  "leave or gone. If nobody qualifies, the owner is asked to name one in " +
  "the table.";

export function routeStep(step: RouteStep, ctx: RouteCtx): RouteVerdict {
  const role = step.chain[step.index];
  if (role === undefined) return { kind: "ok", holder: null };
  const holder = ctx.holderOf(role);
  const because: RouteTrigger | null = holder !== null &&
    ctx.gone.has(holder) ? "left" : holder !== null &&
    ctx.away.has(holder) ? "away" : step.waitingHours > ctx.slaHours
      ? "late" : null;
  if (because === null) return { kind: "ok", holder };
  const dRole = DELEGATE_OF[role];
  const to = ctx.holderOf(dRole);
  const other = step.chain.some((r, i) => i !== step.index && r === dRole);
  const why = (n: string): RouteVerdict => ({ kind: "proposal",
    from: holder, because, need: n });
  if (dRole === role) return why("The table names no other stand-in.");
  if (other) {
    return why(`${SIGN_ROLE_TEXT[dRole]} already signs another step of ` +
      "this request, so using them would merge two required levels.");
  }
  if (to === null) {
    return why(`Nobody holds the ${SIGN_ROLE_TEXT[dRole].toLowerCase()} ` +
      "seat in this company. Name a holder in the signing table.");
  }
  if (to === step.makerId) {
    return why("The only stand-in is the person who asked, and nobody " +
      "signs their own request.");
  }
  if (ctx.away.has(to) || ctx.gone.has(to)) {
    return why(`The stand-in (${SIGN_ROLE_TEXT[dRole]}) is also ` +
      "unavailable.");
  }
  return { kind: "reroute", from: holder, to, toRole: dRole, because,
    rule: `${SIGN_ROLE_TEXT[role]} ${TRIGGER_WORD[because]}; the table ` +
      `names ${SIGN_ROLE_TEXT[dRole]}.` };
}

/** Scenario facts (sample): people away on the demo date. */
export const ROUTE_SCENARIO_AWAY: readonly string[] = ["emp-001",
  "emp-011"];

/** The sample queue the page routes (the live approvals are not moved). */
export interface RouteSample extends RouteStep {
  /** The person the request is about, for line-manager lookups. */
  aboutId: string;
}

export const ROUTE_SAMPLES: readonly RouteSample[] = [
  { id: "rs-1", title: "Salary certificate", makerId: "emp-017",
    aboutId: "emp-017", chain: ["hr", "gm"], index: 0, waitingHours: 6 },
  { id: "rs-2", title: "Visa letter", makerId: "emp-021",
    aboutId: "emp-021", chain: ["hr", "gm"], index: 1, waitingHours: 9 },
  { id: "rs-3", title: "Expense claim", makerId: "emp-018",
    aboutId: "emp-018", chain: ["line-manager", "hr"], index: 0,
    waitingHours: 31 },
  { id: "rs-4", title: "Time off", makerId: "emp-013", aboutId: "emp-013",
    chain: ["line-manager"], index: 0, waitingHours: 12 },
  { id: "rs-5", title: "Access or a role change", makerId: "emp-019",
    aboutId: "emp-019", chain: ["line-manager", "hr", "it"], index: 2,
    waitingHours: 40 },
  { id: "rs-6", title: "Bank letter", makerId: "emp-029",
    aboutId: "emp-029", chain: ["hr"], index: 0, waitingHours: 30 },
];
