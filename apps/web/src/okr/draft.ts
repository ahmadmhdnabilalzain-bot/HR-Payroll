import type { DemoData } from "../demo/data/types";
import type { KrDraft } from "../demo/okr-state";
import { chainOf } from "./store";
import { fmtValue } from "./fmt";
import type { Cycle, Kr, Obj, OkrView } from "./model";
import { ancestors } from "./select";

/**
 * The automation: key results drafted from the role profile and the
 * last cycle, parents suggested from the org chart, and the quarterly
 * review's first draft. Everything here is a suggestion with its basis
 * shown; nothing is saved until a person ticks and saves it.
 */

export interface DraftKr {
  key: string;
  draft: KrDraft;
}

const unitOf = (u: string): KrDraft["unit"] => u === "%" ? "percent"
  : "count";

/**
 * Key results for a person in a cycle. A year cycle links each of their
 * Goals and KPIs, so they update by themselves; a quarter starts each
 * KPI from where the person is now and aims for its target; what the
 * person left unfinished last cycle is offered again from where it
 * stopped.
 */
export function draftKrs(d: DemoData, v: OkrView, personId: string,
  cycle: Cycle): DraftKr[] {
  const role = d.grades.roleOf(personId);
  const goals = d.grades.kpis(personId).goals;
  const out: DraftKr[] = goals.map((g) => ({ key: `goal-${g.id}`,
    draft: cycle.kind === "year" ? { title: g.title, unit: unitOf(g.unit),
      direction: "up", start: 0, target: g.target,
      weight: Math.max(1, g.weight), ownerId: personId,
      source: { kind: "goal", goalId: g.id },
      basis: `Your goal in ${role?.title ?? "your role"}: it updates by ` +
        "itself." } : { title: g.title, unit: unitOf(g.unit),
      direction: "up", start: Math.min(g.target, g.current),
      target: g.target, weight: Math.max(1, g.weight), ownerId: personId,
      source: null, basis: `Your role profile (${role?.title ?? "role"}) ` +
        "scores you on this. It starts from where you are now." } }));
  const left = v.krs.filter((k) => k.ownerId === personId &&
    k.status === "short" && v.cycle(k.cycleId)!.end < cycle.start);
  for (const k of left) {
    out.push({ key: `last-${k.id}`, draft: { title: k.title, unit: k.unit,
      direction: k.direction, start: k.current, target: k.target,
      weight: k.weight, ownerId: personId, source: null,
      basis: `Last cycle, not finished: ${fmtValue(k.unit, k.current)} of ` +
        `${fmtValue(k.unit, k.target)}.` } });
  }
  return out;
}

/** Where a new objective could line up, nearest in the org chart first. */
export function suggestParents(d: DemoData, v: OkrView,
  o: Pick<Obj, "level" | "ownerId" | "departmentId" | "cycleId" | "id" |
  "theme">): Obj[] {
  if (o.level === "company") return [];
  const chain = chainOf(d, o.ownerId);
  const rank = (p: Obj): number => {
    const own = chain.indexOf(p.ownerId);
    return (own >= 0 ? own : 20) + (p.departmentId === o.departmentId
      ? 0 : 5) + (p.theme === o.theme ? 0 : 2);
  };
  const above = o.level === "personal" ? ["department", "personal"]
    : ["company"];
  return v.objs.filter((p) => p.id !== o.id && above.includes(p.level) &&
    p.ownerId !== o.ownerId && v.cycle(p.cycleId)?.state === "open" &&
    !ancestors(v, p).some((a) => a.id === o.id) &&
    (o.level !== "personal" || p.departmentId === o.departmentId))
    .sort((a, b) => rank(a) - rank(b)).slice(0, 3);
}

/** The next cycle after one, for a carry-over. */
export function nextCycle(v: OkrView, c: Cycle): Cycle | undefined {
  return v.cycles.filter((x) => x.kind === c.kind && x.start > c.start)
    .sort((a, b) => a.start.localeCompare(b.start))[0];
}

/** Key results of a cycle that were not finished. */
export const unfinished = (v: OkrView, cycleId: string): Kr[] =>
  v.krs.filter((k) => k.cycleId === cycleId && k.status !== "done" &&
    k.progress < 1 && !k.live);

/** What moved in a cycle: the biggest progress, by check-ins. */
export function moved(v: OkrView, cycleId: string, n = 3): Kr[] {
  return v.krs.filter((k) => k.cycleId === cycleId && !k.live &&
    k.checkIns.length > 0).sort((a, b) => b.progress - a.progress)
    .slice(0, n);
}

/** What slipped: at risk now, or finished short. */
export const slipped = (v: OkrView, cycleId: string): Kr[] =>
  v.krs.filter((k) => k.cycleId === cycleId &&
    (k.status === "at-risk" || k.status === "short"));

/** The first draft of a review: facts the manager then edits. */
export function reviewSummary(d: DemoData, v: OkrView, c: Cycle): string {
  const mine = v.objs.filter((o) => o.cycleId === c.id &&
    o.level !== "personal");
  const krs = v.krs.filter((k) => k.cycleId === c.id &&
    mine.some((o) => o.id === k.objectiveId));
  const name = (id: string): string => d.people.person(id)?.name.en ?? id;
  const done = krs.filter((k) => k.status === "done");
  const list = (ks: readonly Kr[]): string => ks.slice(0, 3).map((k) =>
    k.title).join("; ");
  const parts = [`${c.label}: ${mine.length} objectives and ${krs.length} ` +
    `key results, ${done.length} reached.`];
  const up = moved(v, c.id).filter((k) => mine.some((o) =>
    o.id === k.objectiveId));
  if (up.length > 0) parts.push(`Moved most: ${list(up)}.`);
  const down = slipped(v, c.id).filter((k) => mine.some((o) =>
    o.id === k.objectiveId));
  if (down.length > 0) {
    parts.push(`Slipped: ${list(down)}; ${name(down[0]!.ownerId)} owns the ` +
      "first.");
  }
  const left = unfinished(v, c.id);
  if (left.length > 0) {
    parts.push(`${left.length} key results are not finished and can be ` +
      "carried over.");
  }
  return parts.join(" ");
}
