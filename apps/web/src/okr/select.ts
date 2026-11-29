import type { Cycle, Kr, Obj, OkrView } from "./model";

/** Small reads over the OKR picture (pure). */

/** The open quarter holding the demo's today, else the first open. */
export function defaultCycle(v: OkrView): Cycle {
  const open = v.cycles.filter((c) => c.state === "open");
  return open.find((c) => c.kind === "quarter" && c.start <= v.asOf &&
    c.end >= v.asOf) ?? open[0] ?? v.cycles[0]!;
}

/** The objectives above one, nearest first (cycle-safe). */
export function ancestors(v: OkrView, o: Obj): Obj[] {
  const out: Obj[] = [];
  let at = o.parentId === null ? undefined : v.obj(o.parentId);
  while (at !== undefined && !out.includes(at) && out.length < 8) {
    out.push(at);
    at = at.parentId === null ? undefined : v.obj(at.parentId);
  }
  return out;
}

/** The year cycle a quarter falls in, if there is one. */
export function yearOf(v: OkrView, c: Cycle): Cycle | undefined {
  return c.kind === "year" ? c : v.cycles.find((y) => y.kind === "year" &&
    y.start <= c.start && y.end >= c.end);
}

/**
 * What a cycle's screen shows: its own objectives, and for a quarter
 * the company objectives of its year (the context it serves).
 */
export function inCycle(v: OkrView, cycleId: string): Obj[] {
  const c = v.cycle(cycleId);
  if (c === undefined) return [];
  const year = c.kind === "quarter" ? yearOf(v, c) : undefined;
  return v.objs.filter((o) => o.cycleId === cycleId ||
    (year !== undefined && o.cycleId === year.id &&
      o.level === "company"));
}

export const ownedBy = (v: OkrView, id: string): Obj[] =>
  v.objs.filter((o) => o.ownerId === id);

/** Key results a person owns, open cycles first. */
export function krsOf(v: OkrView, id: string): Kr[] {
  const open = (k: Kr): number => v.cycle(k.cycleId)?.state === "open"
    ? 0 : 1;
  return v.krs.filter((k) => k.ownerId === id).sort((a, b) =>
    open(a) - open(b));
}

export const atRisk = (ks: readonly Kr[]): Kr[] =>
  ks.filter((k) => k.status === "at-risk");

/** Key results of a person that need a check-in or are at risk. */
export const needing = (v: OkrView, id: string): Kr[] =>
  krsOf(v, id).filter((k) => k.status === "at-risk" ||
    (k.due && k.status !== "done" && k.status !== "short"));

export const inDepartment = (v: OkrView, dept: string): Obj[] =>
  v.objs.filter((o) => o.departmentId === dept && o.level !== "company");

/** The open cycles, newest start first. */
export const openCycles = (v: OkrView): Cycle[] => v.cycles.filter((c) =>
  c.state === "open").sort((a, b) => b.start.localeCompare(a.start));

/** Counts for a strip: objectives, at risk, done, on track. */
export function tally(objs: readonly Obj[], krs: readonly Kr[]) {
  return { objectives: objs.length,
    objectivesAtRisk: objs.filter((o) => o.status === "at-risk").length,
    krs: krs.length,
    atRisk: krs.filter((k) => k.status === "at-risk").length,
    done: krs.filter((k) => k.status === "done").length,
    due: krs.filter((k) => k.due && k.status !== "done" &&
      k.status !== "short").length };
}
