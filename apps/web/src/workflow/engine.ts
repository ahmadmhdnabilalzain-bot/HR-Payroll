import type {
  ChainDef,
  Condition,
  Directory,
  Escalation,
  RouteProgress,
  RouteStep,
  SkipReason,
  StepDef,
  WfRequest,
  WfRoute,
} from "./types";

/**
 * The workflow engine, pure: no store, no clock, no screen. `resolve`
 * turns a chain the company built into one request's route (who signs,
 * in which order, which steps run together, which are skipped and
 * why); `progress` says where that route stands given the sign-offs
 * and the demo's today (`asOf`), with the escalations that are due.
 */

/** Why a condition does not hold for this request, or null if it does. */
export function conditionMiss(c: Condition | null, r: WfRequest)
  : SkipReason | null {
  if (c === null) return null;
  if (c.kind === "department") {
    return c.departmentId === r.departmentId ? null
      : { code: "department", want: c.departmentId, have: r.departmentId };
  }
  if (r.amount === null) return { code: "no-amount" };
  if (c.op === ">=") {
    return r.amount >= c.fils ? null
      : { code: "amount-below", limit: c.fils, amount: r.amount };
  }
  return r.amount < c.fils ? null
    : { code: "amount-not-below", limit: c.fils, amount: r.amount };
}

/** The person behind a who, for this request (null: nobody). */
export function personOf(who: StepDef["who"], r: WfRequest,
  dir: Directory): string | null {
  return who.kind === "person" ? who.id : dir.holder(who.id, r.subjectId);
}

function stepOf(def: StepDef, index: number, r: WfRequest,
  dir: Directory): RouteStep {
  const personId = personOf(def.who, r, dir);
  const miss = conditionMiss(def.condition, r);
  const skipped: SkipReason | null = miss ?? (personId === null
    ? { code: "nobody" } : personId === r.subjectId ? { code: "self" }
      : null);
  const esc = def.escalate;
  const toId = esc === null ? null : personOf(esc.to, r, dir);
  const notify = def.notify.map((w) => personOf(w, r, dir))
    .filter((id): id is string => id !== null && id !== r.subjectId);
  return { key: def.id, index, who: def.who, personId,
    name: personId === null ? "" : dir.name(personId), group: 0, order: 0,
    skipped, condition: def.condition,
    escalate: esc === null ? null : { days: esc.days, to: esc.to, toId,
      toName: toId === null ? "" : dir.name(toId) },
    notify: [...new Set(notify)].map((id) => ({ id, name: dir.name(id) })) };
}

/**
 * The route for one request. A step that runs "together" joins the
 * group of the nearest step above that is on the route; the first step
 * on the route always starts group 1.
 */
export function routeOf(def: ChainDef, r: WfRequest, dir: Directory)
  : WfRoute {
  const steps = def.steps.map((s, i) => stepOf(s, i + 1, r, dir));
  let group = 0;
  let order = 0;
  for (const [i, st] of steps.entries()) {
    if (st.skipped !== null) continue;
    if (group === 0 || !def.steps[i]!.together) group += 1;
    order += 1;
    st.group = group;
    st.order = order;
  }
  const warnings = steps.filter((s) => s.skipped?.code === "nobody")
    .map((s) => `Step ${s.index}: nobody holds this role for this person.`);
  if (order === 0) warnings.push("Nobody is left to sign this request.");
  return { type: def.type, version: def.version, steps, warnings };
}

/** Steps on the route (not skipped), in order. */
export const activeSteps = (r: WfRoute): RouteStep[] =>
  r.steps.filter((s) => s.skipped === null);

/** Whole calendar days from one ISO day to another (never negative). */
export function daysBetween(from: string, to: string): number {
  const ms = (iso: string): number => Date.UTC(Number(iso.slice(0, 4)),
    Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
  return Math.max(0, Math.round((ms(to) - ms(from)) / 86_400_000));
}

/** A sign-off on the route: the chain order and the ISO day. */
export interface SignOff { order: number; on: string }

/**
 * Where the route stands. The lowest group with a step still to sign
 * off is waiting; it started on the day the group before it finished
 * (or `startedOn`). Every step of a group must sign off before the next
 * group starts. A waiting step with an escalation is due once it has
 * waited that many days by `asOf`.
 */
export function progress(route: WfRoute, signed: readonly SignOff[],
  startedOn: string, asOf: string): RouteProgress {
  const done = new Set(signed.map((s) => s.order));
  const steps = activeSteps(route);
  const open = steps.filter((s) => !done.has(s.order));
  if (open.length === 0) {
    return { done: true, group: null, waiting: [], since: startedOn,
      escalations: [] };
  }
  const group = Math.min(...open.map((s) => s.group));
  const before = new Set(steps.filter((s) => s.group < group)
    .map((s) => s.order));
  const since = signed.filter((s) => before.has(s.order))
    .map((s) => s.on).sort().at(-1) ?? startedOn;
  const waiting = open.filter((s) => s.group === group);
  const waited = daysBetween(since, asOf);
  const escalations: Escalation[] = waiting.flatMap((s) =>
    s.escalate === null || waited < s.escalate.days ? [] : [{
      key: s.key, order: s.order, days: s.escalate.days, waited,
      toId: s.escalate.toId, toName: s.escalate.toName }]);
  return { done: false, group, waiting, since, escalations };
}

/** Who is told when the step with this order is signed off. */
export function notifyFor(route: WfRoute, order: number): string[] {
  return route.steps.find((s) => s.order === order && order > 0)
    ?.notify.map((n) => n.id) ?? [];
}

export interface Resolution {
  route: WfRoute;
  /** The route's steps by sequence group: who must act, in order. */
  groups: RouteStep[][];
  /** Escalations due on `asOf` for a request sent on `sentOn` that
   * nobody has signed yet. */
  due: Escalation[];
}

/** The route, its groups and what is due on `asOf`. */
export function resolve(def: ChainDef, r: WfRequest, asOf: string,
  dir: Directory, sentOn: string = asOf): Resolution {
  const route = routeOf(def, r, dir);
  const groups: RouteStep[][] = [];
  for (const s of activeSteps(route)) (groups[s.group - 1] ??= []).push(s);
  return { route, groups,
    due: progress(route, [], sentOn, asOf).escalations };
}

/** The number of sequence groups on the route. */
export const groupCount = (r: WfRoute): number =>
  Math.max(0, ...activeSteps(r).map((s) => s.group));
