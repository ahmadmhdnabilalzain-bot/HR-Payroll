import type {
  OkrCheckIn,
  OkrConfidence,
  OkrCycle,
  OkrInitiative,
  OkrKeyResult,
  OkrObjective,
  OkrReview,
  OkrData,
} from "../demo/data/okr-types";
import type { OkrEvent, KrDraft } from "../demo/okr-state";
import { newKrId } from "../demo/okr-state";
import {
  daysBetween,
  expectedProgress,
  krProgress,
  rollup,
  weightedMean,
} from "./math";
import {
  checkInDue,
  objectiveAtRisk,
  reasonText,
  riskReasons,
  statusOf,
  type KrStatus,
  type RiskReason,
} from "./risk";

/**
 * The OKR picture as the screens read it, worked out (pure) from the
 * seed, the log of what people did (demo/okr-state.ts) and who is away
 * today. A check-in moves a key result; closing a cycle freezes it;
 * everything shows everywhere because it is one function.
 */

export interface Cycle extends OkrCycle {
  /** Closed by someone in this demo (can be taken back). */
  closeSeq: number | null;
}

export interface CheckIn extends OkrCheckIn {
  /** The log entry, when made in this demo (can be taken back). */
  seq: number | null;
}

export interface Kr extends OkrKeyResult {
  cycleId: string;
  level: OkrObjective["level"];
  departmentId: string;
  /** The latest value (a check-in, else the starting figure or live). */
  current: number;
  lastOn: string;
  confidence: OkrConfidence | null;
  progress: number;
  expected: number;
  daysSince: number;
  status: KrStatus;
  reasons: RiskReason[];
  reasonTexts: string[];
  /** The weekly check-in is due. */
  due: boolean;
  /** A source feeds it (Goals and KPIs, the staff list). */
  live: boolean;
  carriedFrom: string | null;
  /** Newest first. */
  checkIns: CheckIn[];
}

export interface Obj extends OkrObjective {
  krs: Kr[];
  /** Weighted mean of its key results (0..1). */
  progress: number;
  /** What the aligned work below says (the leaf: its own). */
  rolled: number;
  expected: number;
  status: KrStatus;
  atRisk: boolean;
  /** Made in this demo (log entry), else null. */
  madeSeq: number | null;
  carriedFrom: string | null;
}

export interface OkrView {
  asOf: string;
  cycles: Cycle[];
  objs: Obj[];
  krs: Kr[];
  reviews: OkrReview[];
  /** Newest review entries in the log (can be taken back). */
  reviewSeq: Record<string, number>;
  obj(id: string): Obj | undefined;
  kr(id: string): Kr | undefined;
  cycle(id: string): Cycle | undefined;
  kids(objectiveId: string): Obj[];
  initiatives: OkrInitiative[];
}

const LEVEL_ORDER = { company: 0, department: 1, personal: 2 } as const;

interface Made {
  obj: OkrObjective;
  krs: OkrKeyResult[];
  seq: number;
  on: string;
}

const krOf = (id: string, objectiveId: string, d: KrDraft)
  : OkrKeyResult => ({ id, objectiveId, title: d.title, unit: d.unit,
  direction: d.direction, start: d.start, target: d.target,
  current: d.start, weight: d.weight, ownerId: d.ownerId,
  source: d.source });

/** Objectives and key results the log made, and the carried copies. */
function madeFrom(log: readonly OkrEvent[], base: readonly OkrKeyResult[],
  obs: readonly OkrObjective[]): { made: Made[]; extra: OkrKeyResult[];
  carried: Map<string, { on: string; from: string }> } {
  const made: Made[] = [];
  const extra: OkrKeyResult[] = [];
  const carried = new Map<string, { on: string; from: string }>();
  const allKr = [...base];
  const allOb = [...obs];
  for (const e of log) {
    if (e.kind === "objective") {
      const id = `ob-new-${String(e.seq)}`;
      const o: OkrObjective = { id, cycleId: e.draft.cycleId,
        level: e.draft.level, title: e.draft.title, why: e.draft.why,
        ownerId: e.draft.ownerId, departmentId: e.draft.departmentId,
        parentId: e.draft.parentId, contributors: e.draft.contributors,
        weight: 1, theme: e.draft.theme };
      const krs = e.draft.krs.map((d, i) => krOf(newKrId(e.seq, i), id, d));
      made.push({ obj: o, krs, seq: e.seq, on: e.on });
      allOb.push(o);
      allKr.push(...krs);
    } else if (e.kind === "kr") {
      const k = krOf(newKrId(e.seq, null), e.objectiveId, e.draft);
      extra.push(k);
      allKr.push(k);
      carried.set(k.id, { on: e.on, from: "" });
    } else if (e.kind === "carry") {
      const from = allKr.find((k) => k.id === e.krId);
      const fromOb = allOb.find((o) => o.id === from?.objectiveId);
      if (from === undefined || fromOb === undefined) continue;
      const obId = `${fromOb.id}@${e.toCycleId}`;
      const krId = `${from.id}@${e.toCycleId}`;
      if (allKr.some((k) => k.id === krId)) continue;
      if (!allOb.some((o) => o.id === obId)) {
        const o: OkrObjective = { ...fromOb, id: obId,
          cycleId: e.toCycleId, contributors: fromOb.contributors };
        made.push({ obj: o, krs: [], seq: e.seq, on: e.on });
        allOb.push(o);
        carried.set(obId, { on: e.on, from: fromOb.id });
      }
      const k: OkrKeyResult = { ...from, id: krId, objectiveId: obId,
        start: currentOf(from, log), source: null };
      k.current = k.start;
      extra.push(k);
      allKr.push(k);
      carried.set(krId, { on: e.on, from: from.id });
    }
  }
  return { made, extra, carried };
}

/** A key result's value from the latest value-bearing check-in. */
function currentOf(k: OkrKeyResult, log: readonly OkrEvent[]): number {
  const mine = log.filter((e) => e.kind === "checkin" && e.krId === k.id &&
    e.value !== null);
  const last = mine.at(-1);
  return last?.kind === "checkin" && last.value !== null ? last.value
    : k.current;
}

export interface BuildIn {
  data: OkrData;
  log: readonly OkrEvent[];
  asOf: string;
  /** People on booked leave today. */
  away: ReadonlySet<string>;
  /** Tasks and seeded initiatives, already joined by the caller. */
  initiatives?: OkrInitiative[];
}

export function buildView(i: BuildIn): OkrView {
  const { seed } = i.data;
  const closes = new Map<string, number>();
  for (const e of i.log) {
    if (e.kind === "close") closes.set(e.cycleId, e.seq);
  }
  const cycles: Cycle[] = seed.cycles.map((c) => ({ ...c,
    state: closes.has(c.id) ? "closed" : c.state,
    closeSeq: closes.get(c.id) ?? null }));
  const { made, extra, carried } = madeFrom(i.log, seed.keyResults,
    seed.objectives);
  const align = new Map<string, string | null>();
  const weights = new Map<string, number>();
  for (const e of i.log) {
    if (e.kind === "align") align.set(e.objectiveId, e.parentId);
    if (e.kind === "weight") weights.set(e.krId, e.weight);
  }
  const rawObjs = [...seed.objectives, ...made.map((m) => m.obj)]
    .map((o) => align.has(o.id) ? { ...o, parentId: align.get(o.id)! }
      : o);
  const rawKrs = [...seed.keyResults, ...made.flatMap((m) => m.krs),
    ...extra];
  const checks: CheckIn[] = [...seed.checkIns.map((c) => ({ ...c,
    seq: null })), ...i.log.flatMap((e): CheckIn[] => e.kind === "checkin"
    ? [{ id: `ci-new-${String(e.seq)}`, krId: e.krId, on: e.on,
      byId: e.by, value: e.value, confidence: e.confidence,
      comment: e.comment, seq: e.seq }] : [])];
  const cycleOf = (id: string): Cycle => cycles.find((c) => c.id === id)!;
  const objById = new Map(rawObjs.map((o) => [o.id, o]));
  const createdOn = (id: string): string => carried.get(id)?.on ??
    made.find((m) => m.obj.id === id || m.krs.some((k) => k.id === id))?.on
    ?? i.log.find((e) => e.kind === "kr" &&
      newKrId(e.seq, null) === id)?.on ?? "";
  const krs: Kr[] = rawKrs.filter((k) => objById.has(k.objectiveId))
    .map((k) => {
      const o = objById.get(k.objectiveId)!;
      const cy = cycleOf(o.cycleId);
      const mine = checks.filter((c) => c.krId === k.id).sort((a, b) =>
        b.on.localeCompare(a.on) || (b.seq ?? 0) - (a.seq ?? 0));
      const live = k.source !== null;
      const liveNow = live ? i.data.live(k.source!) : null;
      const typed = mine.find((c) => c.value !== null)?.value ?? null;
      const current = liveNow ?? typed ?? k.current;
      const start = k.start;
      const lastOn = live ? i.asOf : mine[0]?.on ?? (createdOn(k.id) ||
        cy.start);
      const progress = krProgress(start, k.target, current);
      const expected = expectedProgress(cy, i.asOf);
      const daysSince = Math.max(0, daysBetween(lastOn, i.asOf));
      const input = { progress, expected, daysSince,
        ownerAway: i.away.has(k.ownerId), closed: cy.state === "closed" };
      const reasons = riskReasons(input);
      return { ...k, current, weight: weights.get(k.id) ?? k.weight,
        cycleId: o.cycleId, level: o.level, departmentId: o.departmentId,
        lastOn, confidence: mine[0]?.confidence ?? null, progress,
        expected, daysSince, status: statusOf(input), reasons,
        reasonTexts: reasons.map((r) => reasonText(r, input)),
        due: checkInDue(input), live, checkIns: mine,
        carriedFrom: carried.get(k.id)?.from || null };
    });
  const byObjective = (id: string): Kr[] => krs.filter((k) =>
    k.objectiveId === id);
  const childIds = (id: string): string[] => rawObjs.filter((o) =>
    o.parentId === id).map((o) => o.id);
  const own = (id: string): number => weightedMean(byObjective(id).map(
    (k) => ({ value: k.progress, weight: k.weight })));
  const objs: Obj[] = rawObjs.map((o) => {
    const mine = byObjective(o.id);
    const cy = cycleOf(o.cycleId);
    const progress = own(o.id);
    const expected = expectedProgress(cy, i.asOf);
    const madeHere = made.find((m) => m.obj.id === o.id);
    const closed = cy.state === "closed";
    const done = mine.length > 0 && mine.every((k) => k.status === "done");
    const atRisk = !closed && !done && objectiveAtRisk(progress, expected,
      mine.map((k) => ({ status: k.status, weight: k.weight })));
    const status: KrStatus = done ? "done" : closed ? "short"
      : atRisk ? "at-risk" : "on-track";
    return { ...o, krs: mine, progress, expected, atRisk,
      rolled: rollup(o.id, childIds, (k) => objById.get(k)?.weight ?? 1,
        own),
      status, madeSeq: madeHere?.seq ?? null,
      carriedFrom: carried.get(o.id)?.from ?? null };
  }).sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
  const reviewSeq: Record<string, number> = {};
  const logged: OkrReview[] = [];
  for (const e of i.log) {
    if (e.kind !== "review") continue;
    reviewSeq[e.cycleId] = e.seq;
    logged.push({ cycleId: e.cycleId, summary: e.summary,
      decisions: e.decisions, byId: e.by, on: e.on });
  }
  const reviews = [...seed.reviews.filter((r) => !logged.some((l) =>
    l.cycleId === r.cycleId)), ...logged];
  return { asOf: i.asOf, cycles, objs, krs, reviews, reviewSeq,
    obj: (id) => objs.find((o) => o.id === id),
    kr: (id) => krs.find((k) => k.id === id),
    cycle: (id) => cycles.find((c) => c.id === id),
    kids: (id) => objs.filter((o) => o.parentId === id),
    initiatives: i.initiatives ?? seed.initiatives };
}
