import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { recordsOf } from "./model";

/**
 * Contract and pay changes of Emirati staff that may affect Nafis
 * eligibility and must be reported (Ministerial Resolution 663/2022,
 * Art 5(6)). Read only from other slices: a pay revision a person
 * asked for, a transfer, and an ending HR recorded. Nothing is read
 * until someone makes such a change, so the seeded Home stays as it is.
 */
export type ChangeKind = "revision" | "move" | "end";

export interface Change {
  /** Stable, no "/" (it goes in a link and a trail line). */
  key: string;
  kind: ChangeKind;
  employeeId: string;
  on: string;
}

export function changesOf(d: DemoData, s: DemoState): Change[] {
  const emiratis = new Set(recordsOf(d.workforce.seed.people, s.emirati)
    .filter((r) => r.group === "emirati").map((r) => r.id));
  const out: Change[] = [];
  for (const r of s.payRequests) {
    if (r.kind === "revision" && !r.withdrawn &&
      emiratis.has(r.employeeId)) out.push({ key: `rev-${r.id}`,
      kind: "revision", employeeId: r.employeeId,
      on: r.effective ?? r.requestedOn });
  }
  for (const m of s.newMoves) {
    if (emiratis.has(m.employeeId)) out.push({ key: `move-${m.id}`,
      kind: "move", employeeId: m.employeeId, on: m.effectiveOn });
  }
  for (const x of s.newEndings) {
    if (emiratis.has(x.employeeId)) out.push({ key: `end-${x.id}`,
      kind: "end", employeeId: x.employeeId, on: x.lastDay });
  }
  return out;
}

/** Ids of people with a recorded ending or a resignation. */
export function leaversOf(s: DemoState): string[] {
  return [...new Set([...s.newEndings.map((x) => x.employeeId),
    ...s.resignations.map((x) => x.employeeId)])];
}
