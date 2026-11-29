import { fils, type Fils } from "@payroll/engine";
import type { Draft, DraftUnit } from "../../demo/intel-state";
import type {
  WfPerson,
  WfSeed,
} from "../../demo/data/intel-workforce-types";
import { scenario, type Needs, type ScenarioOut } from "./emirati";
import {
  defaultKind,
  NO_EVIDENCE,
  simulateEnd,
  type Ctx,
} from "./whatif";
import type { IntelSettings } from "./types";

/**
 * The org-merge sandbox (spec section 3), pure. A draft is a copy of
 * the live structure that people move around; nothing here reads or
 * writes anything but the draft and the seed, so live data cannot change.
 */

/**
 * The live unit of a person: their department, split by site where the
 * department works at more than one (two branches are two units).
 */
export function liveUnitOf(seed: WfSeed, p: WfPerson): string {
  const sites = new Set(seed.people.filter((x) =>
    x.departmentId === p.departmentId).map((x) => x.location));
  return sites.size > 1 ? `u-${p.departmentId}-${p.location}`
    : `u-${p.departmentId}`;
}

/** A new draft starts as the live structure. */
export function startDraft(seed: WfSeed): {
  units: DraftUnit[]; assign: Record<string, string>;
  managers: Record<string, string | null> } {
  const units: DraftUnit[] = [];
  const assign: Record<string, string> = {};
  const managers: Record<string, string | null> = {};
  for (const p of seed.people) {
    const id = liveUnitOf(seed, p);
    assign[p.id] = id;
    managers[p.id] = p.managerId;
    if (!units.some((u) => u.id === id)) {
      const split = id !== `u-${p.departmentId}`;
      units.push({ id, from: p.departmentId, name: split
        ? `${p.departmentText}, ${p.locationText}` : p.departmentText });
    }
  }
  return { units, assign, managers };
}

export interface PersonCost {
  personId: string;
  unitId: string;
  noticeDays: number | null;
  lastWorkingDate: string | null;
  gratuity: Fils | null;
  leavePay: Fils | null;
  payInLieu: Fils | null;
  total: Fils | null;
  /** Why a figure is missing, in plain words. */
  reason: string | null;
  authorised: boolean;
}

export interface UnitRow {
  unitId: string;
  name: string;
  headcount: number;
  redundant: number;
  monthlyBill: Fils;
  oneOff: Fils;
}

export interface Duplicate {
  /** "across": one role in two units. "doubled": a merge put two
   * holders of one role in one unit. */
  kind: "across" | "doubled";
  jobKey: string;
  title: string;
  grade: number;
  units: { unitId: string; name: string; count: number }[];
}

export type ConflictKind = "manager-redundant" | "line-broken" |
  "manager-grade";

export interface Conflict {
  personId: string;
  managerId: string;
  kind: ConflictKind;
  text: string;
}

export interface MergeOut {
  units: UnitRow[];
  duplicates: Duplicate[];
  costs: PersonCost[];
  conflicts: Conflict[];
  redundant: number;
  authorised: number;
  oneOff: Fils;
  monthlyBefore: Fils;
  monthlyAfter: Fils;
  emirati: ScenarioOut | Needs;
  /** People who moved to a unit other than their department. */
  moved: number;
}

const byId = (seed: WfSeed): Map<string, WfPerson> =>
  new Map(seed.people.map((p) => [p.id, p]));

function costOf(p: WfPerson, unitId: string, ctx: Ctx): PersonCost {
  const kind = defaultKind(p, ctx.asOf);
  const out = simulateEnd(p, { kind, noticeGivenDate: ctx.asOf,
    agreedNoticeDays: null, payInLieu: true, deductions: [],
    claimOverride: null, complaintScenario: false,
    evidence: NO_EVIDENCE }, ctx);
  const lieu = out.figures.find((f) => f.id === "notice.pay")?.money ?? null;
  const s = out.settlement;
  const parts = [s?.total ?? null, lieu];
  const total = out.notice === null || s === null ? null
    : fils((parts[0] ?? 0n) + (parts[1] ?? 0n));
  return { personId: p.id, unitId,
    noticeDays: out.notice?.noticeDays ?? null,
    lastWorkingDate: out.notice?.lastWorkingDate ?? null,
    gratuity: s?.gratuity ?? null, leavePay: s?.leavePay ?? null,
    payInLieu: lieu, total, reason: out.reasons[0] ?? null,
    authorised: p.regulated === "authorised" };
}

function duplicatesOf(seed: WfSeed, live: WfPerson[], d: Draft)
  : Duplicate[] {
  const groups = new Map<string, WfPerson[]>();
  for (const p of live) {
    const k = `${p.jobKey}|${String(p.grade)}`;
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  const out: Duplicate[] = [];
  for (const g of groups.values()) {
    const units = [...new Set(g.map((p) => d.assign[p.id]!))];
    const row = (u: string) => ({ unitId: u, name: d.units.find((x) =>
      x.id === u)?.name ?? u, count: g.filter((p) =>
      d.assign[p.id] === u).length });
    const base = { jobKey: g[0]!.jobKey, title: g[0]!.jobTitle,
      grade: g[0]!.grade };
    if (units.length >= 2) {
      out.push({ kind: "across", ...base, units: units.map(row) });
      continue;
    }
    const lives = new Set(g.map((p) => liveUnitOf(seed, p)));
    if (g.length >= 2 && lives.size >= 2) {
      out.push({ kind: "doubled", ...base, units: units.map(row) });
    }
  }
  return out.sort((a, b) => a.title < b.title ? -1 : 1);
}

function conflictsOf(seed: WfSeed, live: WfPerson[],
  all: Map<string, WfPerson>, d: Draft): Conflict[] {
  const out: Conflict[] = [];
  const red = new Set(d.redundant);
  for (const p of live) {
    const mid = d.managers[p.id] ?? null;
    if (mid === null) continue;
    const m = all.get(mid);
    if (m === undefined) continue;
    if (red.has(mid)) {
      out.push({ personId: p.id, managerId: mid,
        kind: "manager-redundant",
        text: "Reports to someone marked redundant in this draft" });
      continue;
    }
    if (m.grade <= p.grade) out.push({ personId: p.id, managerId: mid,
      kind: "manager-grade",
      text: "The manager's grade is not above the report's" });
    const liveSame = liveUnitOf(seed, m) === liveUnitOf(seed, p);
    if (liveSame && d.assign[mid] !== d.assign[p.id]) {
      out.push({ personId: p.id, managerId: mid, kind: "line-broken",
        text: "Was in the same department as the manager; the draft " +
          "puts them in different units" });
    }
  }
  return out;
}

export function analyse(seed: WfSeed, d: Draft, s: IntelSettings,
  ctx: Ctx): MergeOut {
  const all = byId(seed);
  const red = new Set(d.redundant);
  const live = seed.people.filter((p) => !red.has(p.id));
  const costs = seed.people.filter((p) => red.has(p.id))
    .map((p) => costOf(p, d.assign[p.id]!, ctx));
  const sum = (xs: bigint[]): Fils => fils(xs.reduce((a, x) => a + x, 0n));
  const units = d.units.map((u) => {
    const here = seed.people.filter((p) => d.assign[p.id] === u.id);
    const stay = here.filter((p) => !red.has(p.id));
    return { unitId: u.id, name: u.name, headcount: stay.length,
      redundant: here.length - stay.length,
      monthlyBill: sum(stay.map((p) => p.monthlyWage)),
      oneOff: sum(costs.filter((c) => c.unitId === u.id)
        .map((c) => c.total ?? 0n)) };
  });
  const moved = seed.people.filter((p) =>
    d.assign[p.id] !== liveUnitOf(seed, p)).length;
  return { units, duplicates: duplicatesOf(seed, live, d), costs,
    conflicts: conflictsOf(seed, live, all, d), redundant: costs.length,
    authorised: costs.filter((c) => c.authorised).length,
    oneOff: sum(costs.map((c) => c.total ?? 0n)),
    monthlyBefore: sum(seed.people.map((p) => p.monthlyWage)),
    monthlyAfter: sum(live.map((p) => p.monthlyWage)),
    emirati: scenario(seed.people, s, d.redundant.map((id) =>
      ({ kind: "leave" as const, personId: id }))), moved };
}
