import { fils, type Fils } from "@payroll/engine";
import { CONNECTORS, sourceOf, type JbFail } from "./connectors";
import type { JbEntry } from "./state";

/**
 * The job-board log folded into what the screens show: the status of
 * each board for each position, its applications, its cost, and the
 * report rows. Pure. An entry an undo took back is not in force.
 */
export type BoardStatus = "not-published" | "published" | "closed" |
  "refused";

export interface BoardView {
  status: BoardStatus;
  reason: JbFail | null;
  /** The date of the latest publish, update or close. */
  on: string | null;
  /** The reference of the live posting (its log number), or null. */
  ref: string | null;
  /** Ever published (a posting counts once it has been on the board). */
  posted: boolean;
  /** Demo applications received through this board for this position. */
  received: number;
  /** The latest cost HR typed for this posting, or null. */
  cost: Fils | null;
  /** The seq of the latest step, if an undo could take it back. */
  latestSeq: number | null;
}

/** Entries still in force: not an undo, and not taken back. */
export function liveJb(log: readonly JbEntry[]): JbEntry[] {
  const undone = new Set(log.flatMap((e) => e.op.kind === "undo"
    ? [e.op.of] : []));
  return log.filter((e) => e.op.kind !== "undo" && !undone.has(e.seq));
}

const onPair = (e: JbEntry, reqKey: string, connectorId: string): boolean =>
  e.op.kind !== "undo" && e.op.reqKey === reqKey &&
  e.op.connectorId === connectorId;

/** The position's and board's latest step still in force. */
export function latestStep(log: readonly JbEntry[], reqKey: string,
  connectorId: string): JbEntry | undefined {
  return liveJb(log).filter((e) => onPair(e, reqKey, connectorId)).at(-1);
}

/** The number of receive steps in force for this board (the next press
 * is the next batch). */
export function receivedBatches(log: readonly JbEntry[], reqKey: string,
  connectorId: string): number {
  return liveJb(log).filter((e) => e.op.kind === "receive" &&
    onPair(e, reqKey, connectorId)).length;
}

/** True when an applicant of a receive step has moved on the pipeline,
 * so the step can no longer be taken back. */
export function movedOn(moveSteps: Record<string, unknown>,
  e: JbEntry): boolean {
  return e.recSeqs.some((seq) => moveSteps[`stage:rcand-${seq}`] !==
    undefined);
}

export function statusOf(log: readonly JbEntry[], reqKey: string,
  connectorId: string): BoardView {
  const live = liveJb(log).filter((e) => onPair(e, reqKey, connectorId));
  const steps = live.filter((e) => e.op.kind === "publish" ||
    e.op.kind === "update" || e.op.kind === "close");
  const last = steps.at(-1);
  const pub = live.filter((e) => e.op.kind === "publish" &&
    e.op.outcome.ok).at(-1);
  const costs = live.filter((e) => e.op.kind === "cost").at(-1);
  const received = live.reduce((n, e) => n + e.recSeqs.length, 0);
  const base = {
    posted: live.some((e) => e.op.kind === "publish" &&
      e.op.outcome.ok),
    received,
    cost: costs !== undefined && costs.op.kind === "cost"
      ? costs.op.amount : null,
    latestSeq: live.at(-1)?.seq ?? null,
  };
  if (last === undefined) return { ...base, status: "not-published",
    reason: null, on: null, ref: null };
  const o = last.op;
  if (o.kind === "close") return { ...base, status: "closed", reason: null,
    on: last.on, ref: null };
  if (o.kind !== "publish" && o.kind !== "update") {
    return { ...base, status: "not-published", reason: null, on: null,
      ref: null };
  }
  if (o.outcome.ok) return { ...base, status: "published", reason: null,
    on: last.on, ref: pub === undefined ? null
      : `DEMO-${String(pub.seq).padStart(4, "0")}` };
  return { ...base, status: "refused", reason: o.outcome.reason,
    on: last.on, ref: null };
}

export interface CandidateRow {
  requisitionId: string;
  source: string;
  /** Hired, rejected or withdrawn: no longer on the pipeline. */
  closed: boolean;
}

export interface ReportRow {
  connectorId: string;
  name: { en: string; ar: string };
  postings: number;
  applications: number;
  onPipeline: number;
  /** Sum of the costs recorded, in fils. */
  cost: Fils;
  /** How many positions have a cost recorded. */
  costed: number;
  /** Cost per application over the costed positions, in whole fils. */
  perApplication: Fils | null;
}

/** One row per Demo connector: postings, applications, candidates on
 * the pipeline from that board, cost and cost per application. */
export function reportRows(log: readonly JbEntry[],
  reqKeys: readonly string[], candidates: readonly CandidateRow[])
  : ReportRow[] {
  return CONNECTORS.map((c): ReportRow => {
    const views = reqKeys.map((k) => statusOf(log, k, c.id));
    const costed = views.flatMap((v) => v.cost === null ? [] : [v]);
    const total = costed.reduce<bigint>((sum, v) => sum +
      BigInt(v.cost ?? 0), 0n);
    const costedApps = costed.reduce((n, v) => n + v.received, 0);
    const applications = views.reduce((n, v) => n + v.received, 0);
    const src = sourceOf(c);
    return {
      connectorId: c.id, name: c.name,
      postings: views.filter((v) => v.posted).length,
      applications,
      onPipeline: candidates.filter((x) => x.source === src &&
        !x.closed && reqKeys.includes(x.requisitionId)).length,
      cost: fils(total), costed: costed.length,
      perApplication: costedApps === 0 ? null
        : fils(total / BigInt(costedApps)),
    };
  });
}
