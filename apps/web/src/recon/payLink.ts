import type {
  ReconException,
  Resolution,
  StatementLine,
} from "../demo/data/recon-types";
import type { Batch, World } from "../payables/model";
import { batchTotal } from "../payables/world";

/**
 * The explicit link between a paid supplier payment batch (Payables)
 * and a bank line in Pay > Bank reconciliation. Nothing is matched by
 * itself: a person picks the batch and a bank-side debit that carries
 * exactly its amount, and the exception is settled as "Matched by
 * hand" with a marker that names the batch. The link is therefore the
 * resolution itself: reopening the exception takes the link back, and
 * a signed-off month keeps it. Pure: no clock, no state.
 */
export const LINK_MARK = "payables:";

export const markOf = (batchId: string): string => `${LINK_MARK}${batchId}`;

/** The batch a resolution links, or null when it is not a link. */
export function batchOfResolution(r: Resolution | null | undefined)
  : string | null {
  return r !== null && r !== undefined && r.kind === "manual" &&
    r.message !== undefined && r.message.startsWith(LINK_MARK)
    ? r.message.slice(LINK_MARK.length) : null;
}

export interface PaidBatch {
  id: string;
  ref: string;
  /** Whole fils, as Payables holds it. */
  total: number;
  paidOn: string | null;
}

/** The batches Payables has marked paid, oldest first. */
export function paidBatches(w: World): PaidBatch[] {
  return w.batches.filter((b: Batch) => b.state === "paid")
    .map((b) => ({ id: b.id, ref: b.ref, total: batchTotal(w, b),
      paidOn: b.paidOn }))
    .sort((a, b) => (a.paidOn ?? "").localeCompare(b.paidOn ?? "") ||
      a.ref.localeCompare(b.ref));
}

export interface Candidate {
  exceptionId: string;
  line: StatementLine;
  /** The bank line also carries the batch's own reference. */
  byRef: boolean;
}

const alnum = (s: string): string => s.toLowerCase()
  .replace(/[^a-z0-9]/g, "");

/**
 * The open bank-side debits that carry exactly the batch's amount, the
 * ones that name its reference first. A line the bank reported as a
 * memo, a credit, a repeat, or one already settled is never offered.
 */
export function candidatesFor(b: PaidBatch,
  exceptions: readonly ReconException[],
  lines: readonly StatementLine[]): Candidate[] {
  const out: Candidate[] = [];
  for (const e of exceptions) {
    if (e.klass !== "bank-only" || e.resolution !== null ||
      e.lineIds.length !== 1) continue;
    const line = lines.find((l) => l.id === e.lineIds[0]);
    if (line === undefined || line.direction !== "debit" || line.memo ||
      line.amount !== BigInt(b.total)) continue;
    out.push({ exceptionId: e.id, line,
      byRef: alnum(`${line.narrative} ${line.reference}`)
        .includes(alnum(b.ref)) });
  }
  return out.sort((x, y) => Number(y.byRef) - Number(x.byRef) ||
    x.line.date.localeCompare(y.line.date) ||
    x.line.id.localeCompare(y.line.id));
}

export interface Linked {
  batchId: string;
  /** `${period}|${exception id}`, the key the resolution is held under. */
  key: string;
  by: string;
  on: string;
}

/** Every link held, across the months, by batch (the first wins). */
export function linksIn(resolutions: Readonly<Record<string, Resolution>>)
  : Map<string, Linked> {
  const out = new Map<string, Linked>();
  for (const [key, r] of Object.entries(resolutions)) {
    const id = batchOfResolution(r);
    if (id !== null && !out.has(id)) {
      out.set(id, { batchId: id, key, by: r.by, on: r.on });
    }
  }
  return out;
}
