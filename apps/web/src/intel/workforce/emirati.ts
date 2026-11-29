import {
  emiratiRule,
  fils,
  formatAed,
  mulDiv,
  type Fils,
} from "@payroll/engine";
import type {
  WfGradeStart,
  WfPerson,
} from "../../demo/data/intel-workforce-types";
import { intelParam, statusOf } from "./rules";
import type { SourceStatus } from "../../components/explain";
import type { IntelSettings } from "./types";

/**
 * The Emiratisation optimiser (spec section 2): the Emirati share
 * against the tenant's target, the gap in posts, and what hiring or
 * leaving one person does. It reports share and gap only: no fine, no
 * contribution for a bank or insurer (CBUAE C 6/2025 penalises
 * circumvention and false data, not a missed percentage as such), and it
 * never offers a way to get nearer the target by counting fewer people.
 */

export interface Position {
  /** People counted under the counting rule. */
  base: number;
  /** Emirati nationals among them. */
  nationals: number;
  /** Whole basis points, rounded down. */
  shareBps: number;
  /** Posts needed at the target, rounded up. */
  required: number;
  /** Posts still to fill (zero when the target is met). */
  gap: number;
  /** Nationals above the required number. */
  surplus: number;
}

export type Change =
  | { kind: "hire"; emirati: boolean; skilled: boolean; count: number }
  | { kind: "leave"; personId: string }
  | { kind: "reclassify"; personId: string; skilled: boolean };

export interface Needs { ok: false; reasons: string[] }

export function missingInputs(s: IntelSettings): string[] {
  const out: string[] = [];
  if (s.targetBps === null) out.push("The target share has not been " +
    "entered. Enter it in the settings with its source.");
  if (s.targetSource.trim() === "") out.push("The source of the target " +
    "has not been entered. A target without a source is not counted.");
  return out;
}

/** Counting rule applied to a list: who is in the base. */
export function counted(people: readonly WfPerson[], s: IntelSettings)
  : WfPerson[] {
  return s.countingRule === "skilled-only"
    ? people.filter((p) => p.skilled) : [...people];
}

export function positionOf(base: number, nationals: number,
  targetBps: number): Position {
  const shareBps = base === 0 ? 0 : Math.floor(nationals * 10000 / base);
  const required = Math.ceil(targetBps * base / 10000);
  const gap = Math.max(0, required - nationals);
  return { base, nationals, shareBps, required, gap,
    surplus: Math.max(0, nationals - required) };
}

export function position(people: readonly WfPerson[], s: IntelSettings)
  : Position | Needs {
  const why = missingInputs(s);
  if (why.length > 0) return { ok: false, reasons: why };
  const c = counted(people, s);
  return positionOf(c.length, c.filter((p) => p.uaeNational).length,
    s.targetBps!);
}

export const isNeeds = <T extends object>(x: T | Needs): x is Needs =>
  "ok" in x;

/** The fewest Emirati hires that reach the target, or 0 when met. */
export function hiresToTarget(base: number, nationals: number,
  targetBps: number): number {
  if (nationals * 10000 >= targetBps * base) return 0;
  if (targetBps >= 10000) return Number.POSITIVE_INFINITY;
  return Math.ceil((targetBps * base - nationals * 10000) /
    (10000 - targetBps));
}

const aedOf = (key: string): string =>
  formatAed(fils(BigInt(Number(emiratiRule(key).value))));

/** The resolution text was read (LEDGER 24bt): the fines are those of
 * its Article 2, and Article 6(8) sets the target on the status before
 * a circumvention. Amounts come from the engine's rule pack. */
export const CABINET_43 = "Under Cabinet Resolution No. 43 of 2025, " +
  "companies face financial penalties if they deliberately reduce their " +
  "employee numbers, change their workforce classification or use other " +
  "means to avoid meeting mandatory Emiratisation targets: " +
  `${aedOf("emirati.circumvention.fine_1")} the first time, ` +
  `${aedOf("emirati.circumvention.fine_2")} the second and ` +
  `${aedOf("emirati.circumvention.fine_3")} the third (Article 2); the ` +
  "target is then set on the status before the circumvention " +
  "(Article 6(8)). The text was read; a lawyer should verify it.";

export const CBUAE_6_2025 = "For banks and insurers the CBUAE's " +
  "Emiratization violations regulation (C 6/2025) names circumvention " +
  "and false data as violations.";

export interface ScenarioOut {
  before: Position;
  after: Position;
  /** Headcount in the base falls, or a role is reclassified down. */
  reduces: boolean;
  /** The share rose only because fewer people are counted. */
  raisedBySmallerBase: boolean;
  warnings: string[];
  headcountDelta: number;
}

function apply(people: readonly WfPerson[], changes: readonly Change[])
  : WfPerson[] {
  let out = [...people];
  let n = 0;
  for (const ch of changes) {
    if (ch.kind === "leave") {
      out = out.filter((p) => p.id !== ch.personId);
    } else if (ch.kind === "reclassify") {
      out = out.map((p) => p.id === ch.personId
        ? { ...p, skilled: ch.skilled } : p);
    } else {
      const tpl = people[0];
      if (tpl === undefined) continue;
      for (let i = 0; i < Math.max(0, Math.floor(ch.count)); i += 1) {
        n += 1;
        out.push({ ...tpl, id: `new-${String(n)}`,
          uaeNational: ch.emirati, skilled: ch.skilled, managerId: null });
      }
    }
  }
  return out;
}

/** Before and after for a list of changes, with the warnings. */
export function scenario(people: readonly WfPerson[], s: IntelSettings,
  changes: readonly Change[]): ScenarioOut | Needs {
  const before = position(people, s);
  if (isNeeds(before)) return before;
  const afterPeople = apply(people, changes);
  const after = position(afterPeople, s);
  if (isNeeds(after)) return after;
  const leaves = changes.filter((c) => c.kind === "leave").length;
  const reclass = changes.some((c) => c.kind === "reclassify" &&
    people.find((p) => p.id === c.personId)?.skilled !== c.skilled);
  const reduces = after.base < before.base || leaves > 0 || reclass;
  const raised = after.shareBps > before.shareBps &&
    after.nationals <= before.nationals;
  const warnings: string[] = [];
  if (reduces) {
    warnings.push(CABINET_43);
    if (s.sectorProfile !== "sme") warnings.push(CBUAE_6_2025);
  }
  if (raised) warnings.push("The share rose only because fewer people " +
    "are counted. That is not progress towards the target.");
  return { before, after, reduces, raisedBySmallerBase: raised, warnings,
    headcountDelta: afterPeople.length - people.length };
}

export interface Option {
  grade: number;
  posts: number;
  /** Monthly basic pay of the new posts. */
  monthly: Fils;
  /** One year of basic pay plus the entered permit fee per post. */
  firstYear: Fils;
  feeEntered: boolean;
  status: SourceStatus;
}

/**
 * Cost of reaching the target by hiring Emiratis at a grade's starting
 * basic pay: a proposal to sign off or decline, never an action. Only
 * options that ADD Emirati posts exist here.
 */
export function options(people: readonly WfPerson[], s: IntelSettings,
  starts: readonly WfGradeStart[], grades: readonly number[])
  : Option[] | Needs {
  const pos = position(people, s);
  if (isNeeds(pos)) return pos;
  const n = hiresToTarget(pos.base, pos.nationals, s.targetBps!);
  if (n === 0 || !Number.isFinite(n)) return [];
  return grades.map((grade) => {
    const start = starts.find((g) => g.grade === grade)!.startBasic;
    const monthly = mulDiv(start, BigInt(n), 1n, "DOWN");
    const fee = s.permitFeeFils === null ? 0n
      : s.permitFeeFils * BigInt(n);
    return { grade, posts: n, monthly,
      firstYear: fils(monthly * 12n + fee),
      feeEntered: s.permitFeeFils !== null, status: "convention" };
  });
}

export interface Contribution {
  monthly: Fils;
  status: SourceStatus;
  label: string;
}

/** The stated contribution: only under the `MOHRE_50` regime, and only
 * as an indicative figure from the stated rate. */
export function contribution(pos: Position, s: IntelSettings,
  onDate: string): Contribution | null {
  if (s.regime !== "MOHRE_50") return null;
  const p = intelParam("mohreMonthlyContributionFils", onDate);
  return { monthly: mulDiv(fils(BigInt(p.value as number)),
    BigInt(pos.gap), 1n, "DOWN"), status: statusOf(p),
  label: "Indicative, from the stated rate, not a notice: unfilled " +
    "posts x the monthly rate stated by u.ae (single source; no " +
    "effective date and no formula were found)" };
}

export const bpsText = (bps: number): string =>
  `${(bps / 100).toFixed(1)}%`;
