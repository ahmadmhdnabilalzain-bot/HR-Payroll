import { basicOfCompany } from "../../desk/bonus/basic";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { cycleViews, reviewViews } from "../../people/appraisal/model";
import {
  bandOf,
  budgetLines,
  incrementOf,
  newBasicOf,
  seedPool,
  total,
  type Band,
  type ProposalStatus,
} from "./model";
import {
  counts,
  keyOf,
  poolOf,
  statusOf,
  tableOf,
  type Proposal,
} from "./state";

/**
 * What the proposals read, read-only: the final (calibrated) rating of
 * each person in an appraisal cycle, and their monthly basic from the
 * roster. Nothing here writes to appraisal or pay.
 */
export interface Rated { employeeId: string; name: string; rating: number;
  managerId: string | null; managerName: string; basic: bigint }

/** People whose rating stands after calibration, with a basic. */
export function ratedIn(d: DemoData, s: DemoState, cycleId: string)
  : Rated[] {
  return reviewViews(d, s, cycleId).flatMap((r) => {
    const basic = basicOfCompany(r.employeeId);
    return r.finalRating === null || (r.final === null && r.move === null)
      || basic === null ? [] : [{ employeeId: r.employeeId, name: r.name,
        rating: r.finalRating, managerId: r.managerId,
        managerName: r.managerName, basic }];
  });
}

export interface CycleChoice { id: string; name: string }

/** Cycles that have at least one rating standing after calibration. */
export const cycleChoices = (d: DemoData, s: DemoState): CycleChoice[] =>
  cycleViews(d, s).filter((c) => ratedIn(d, s, c.spec.id).length > 0)
    .map((c) => ({ id: c.spec.id, name: c.spec.name }));

export const DEFAULT_CYCLE = "cyc-2026-mid";

export interface Row {
  key: string;
  who: Rated;
  band: Band;
  basic: bigint;
  bp: number;
  increment: bigint;
  newBasic: bigint;
  status: ProposalStatus;
  proposal: Proposal | undefined;
  over: boolean;
  running: bigint;
}

export interface Board {
  rows: Row[];
  pool: bigint;
  /** The pool is the starting placeholder, not entered by the GM. */
  seeded: boolean;
  used: bigint;
  over: boolean;
}

/** One cycle: a row per rated person, the pool and the running total. */
export function board(d: DemoData, s: DemoState, cycleId: string): Board {
  const people = ratedIn(d, s, cycleId);
  const table = tableOf(s);
  const entered = poolOf(s, cycleId);
  const pool = entered ?? seedPool(people.map((p) => p.basic));
  const lines = budgetLines(Object.entries(s.ppProposals)
    .filter(([, p]) => p.cycleId === cycleId && counts(p))
    .map(([key, p]) => ({ key, seq: p.seq,
      increment: incrementOf(p.basic, p.bp) })), pool);
  const rows = people.flatMap((who): Row[] => {
    const key = keyOf(cycleId, who.employeeId);
    const proposal = s.ppProposals[key];
    const band = bandOf(table, proposal?.rating ?? who.rating);
    if (band === null) return [];
    const basic = proposal?.basic ?? who.basic;
    const bp = proposal?.bp ?? band.defaultBp;
    const line = lines.find((l) => l.key === key);
    return [{ key, who, band, basic, bp,
      increment: incrementOf(basic, bp), newBasic: newBasicOf(basic, bp),
      status: statusOf(proposal), proposal, over: line?.over ?? false,
      running: line?.running ?? 0n }];
  });
  const used = total(lines);
  return { rows, pool, seeded: entered === null, used, over: used > pool };
}
