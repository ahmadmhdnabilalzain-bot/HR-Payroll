import type { BalanceHeld, BalanceValues } from "./balances";
import type { Counts } from "./diff";
import { keyOf } from "./norm";
import type { DemoPerson, KnownIndex, KnownPerson, PersonValues }
  from "./people";
import { knownFromDemo } from "./people";

/**
 * Batches and the overlay they make. The overlay is never stored: it is
 * worked out from the batches that stand (not rolled back), oldest
 * first, so rolling a batch back is simply leaving it out and the
 * result is exactly what it was before the batch. Demo data is never
 * touched.
 */
export type BatchKind = "people" | "balances";
export type BatchStatus = "live" | "pending" | "rolled-back";

export interface PeopleBatchRow {
  key: string;
  id: string;
  status: "new" | "changed";
  values: PersonValues;
}

export interface BalanceBatchRow {
  key: string;
  id: string;
  status: "new" | "changed";
  values: BalanceValues;
}

export interface HistoryLine {
  on: string;
  by: string;
  what: "committed" | "rollback-requested" | "rollback-signed" |
    "rollback-cancelled" | "rolled-back";
}

export interface Rollback {
  reason: string;
  by: string;
  on: string;
  needsGm: boolean;
  signedBy: string | null;
  signedOn: string | null;
}

export interface ImportBatch {
  no: number;
  /** Stops a double click committing twice. */
  key: string;
  kind: BatchKind;
  by: string;
  on: string;
  fileName: string;
  nameHash: string;
  contentHash: string;
  /** Balances: the date the year-to-date figures stand at. */
  asOf: string | null;
  counts: Counts;
  people: PeopleBatchRow[];
  balances: BalanceBatchRow[];
  status: BatchStatus;
  rollback: Rollback | null;
  history: HistoryLine[];
}

const standing = (b: readonly ImportBatch[]): ImportBatch[] =>
  b.filter((x) => x.status !== "rolled-back")
    .sort((p, q) => p.no - q.no);

/** People as the import knows them: the company file with the standing
 * batches laid over it. */
export function knownWith(demo: readonly DemoPerson[],
  batches: readonly ImportBatch[]): KnownIndex {
  const idx = knownFromDemo(demo);
  for (const b of standing(batches)) {
    for (const r of b.people) {
      const was = idx.get(keyOf(r.key)) ?? idx.get(keyOf(r.id));
      const fields: PersonValues = { ...(was?.fields ?? {}), ...r.values };
      const k: KnownPerson = { key: was?.key ?? keyOf(r.key),
        id: was?.id ?? r.id, source: was?.source ?? "import", fields };
      idx.set(k.key, k);
      idx.set(keyOf(r.id), k);
      const num = fields.personId;
      if (num !== undefined) idx.set(keyOf(num), k);
    }
  }
  return idx;
}

/** The people the batches add or change, one entry each. */
export function overlayPeople(demo: readonly DemoPerson[],
  batches: readonly ImportBatch[]): KnownPerson[] {
  const touched = new Set<string>();
  for (const b of standing(batches)) {
    for (const r of b.people) touched.add(r.key);
  }
  const idx = knownWith(demo, batches);
  const out = new Map<string, KnownPerson>();
  for (const k of touched) {
    const p = idx.get(k);
    if (p !== undefined) out.set(p.key, p);
  }
  return [...out.values()].sort((a, b) => a.key.localeCompare(b.key));
}

/** The opening balances held: the latest standing batch wins. */
export function balancesHeld(batches: readonly ImportBatch[]):
  Map<string, BalanceValues> {
  const m = new Map<string, BalanceValues>();
  for (const b of standing(batches)) {
    for (const r of b.balances) m.set(r.key, r.values);
  }
  return m;
}

export const asHeld = (m: Map<string, BalanceValues>): BalanceHeld => m;

/** Which batch last set a person's balances. */
export function balanceSource(batches: readonly ImportBatch[]):
  Map<string, number> {
  const m = new Map<string, number>();
  for (const b of standing(batches)) {
    for (const r of b.balances) m.set(r.key, b.no);
  }
  return m;
}
