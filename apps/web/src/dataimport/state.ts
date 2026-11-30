import type { Role } from "../demo/state";
import type { Counts } from "./diff";
import type { BalanceBatchRow, BatchKind, ImportBatch, PeopleBatchRow }
  from "./overlay";

/**
 * The data import slice (PEO-024): numbered batches, dry-run log and
 * the one setting `dataimport.rollbackNeedsGm` (default off: HR's
 * roll back is final; on: the General manager signs it off too). Every
 * action carries its own date and author; nothing here reads a clock.
 * Batches are never deleted: a roll back changes a status.
 */
export interface DryRunLog {
  no: number;
  kind: BatchKind;
  by: string;
  on: string;
  nameHash: string;
  counts: Counts;
}

export interface ImportSettings {
  version: number;
  rollbackNeedsGm: boolean;
  /** `dataimport.extraChecks`: the engine's extra check pass (default
   * off; a state saved before it existed reads as off). */
  extraChecks?: boolean;
  by: string;
  on: string;
}

export interface DataImportSlice {
  diBatches: ImportBatch[];
  diSeq: number;
  diRuns: DryRunLog[];
  diRunSeq: number;
  diSettings: ImportSettings;
}

export type DataImportAction =
  | { type: "di-dryrun"; kind: BatchKind; by: string; role: Role;
    on: string; nameHash: string; counts: Counts }
  | { type: "di-commit"; key: string; kind: BatchKind; by: string;
    role: Role; on: string; fileName: string; nameHash: string;
    contentHash: string; asOf: string | null; counts: Counts;
    people: PeopleBatchRow[]; balances: BalanceBatchRow[] }
  | { type: "di-rollback"; no: number; reason: string; by: string;
    role: Role; on: string }
  | { type: "di-rollback-sign"; no: number; by: string; role: Role;
    on: string }
  | { type: "di-rollback-cancel"; no: number; by: string; role: Role;
    on: string }
  | { type: "di-settings"; rollbackNeedsGm: boolean;
    extraChecks?: boolean; by: string; role: Role; on: string };

export const DI_INITIAL: DataImportSlice = { diBatches: [], diSeq: 0,
  diRuns: [], diRunSeq: 0, diSettings: { version: 0,
    rollbackNeedsGm: false, extraChecks: false, by: "", on: "" } };

export const MAX_RUNS = 30;
export const MIN_REASON = 3;

const isHr = (r: Role): boolean => r === "hr";
const isHrOrGm = (r: Role): boolean => r === "hr" || r === "gm";

const patch = (s: DataImportSlice & object, no: number,
  f: (b: ImportBatch) => ImportBatch): ImportBatch[] =>
  s.diBatches.map((b) => b.no === no ? f(b) : b);

export function reduceImport<S extends DataImportSlice>(s: S,
  a: DataImportAction): S {
  switch (a.type) {
    case "di-dryrun": {
      if (!isHr(a.role)) return s;
      const no = s.diRunSeq + 1;
      return { ...s, diRunSeq: no, diRuns: [...s.diRuns, { no,
        kind: a.kind, by: a.by, on: a.on, nameHash: a.nameHash,
        counts: a.counts }].slice(-MAX_RUNS) };
    }
    case "di-commit": {
      if (!isHr(a.role)) return s;
      if (s.diBatches.some((b) => b.key === a.key)) return s;
      if (a.counts.new + a.counts.changed === 0) return s;
      const no = s.diSeq + 1;
      const batch: ImportBatch = { no, key: a.key, kind: a.kind,
        by: a.by, on: a.on, fileName: a.fileName, nameHash: a.nameHash,
        contentHash: a.contentHash, asOf: a.asOf, counts: a.counts,
        people: a.kind === "people" ? a.people : [],
        balances: a.kind === "balances" ? a.balances : [],
        status: "live", rollback: null,
        history: [{ on: a.on, by: a.by, what: "committed" }] };
      return { ...s, diSeq: no, diBatches: [...s.diBatches, batch] };
    }
    case "di-rollback": {
      if (!isHr(a.role) || a.reason.trim().length < MIN_REASON) return s;
      const b = s.diBatches.find((x) => x.no === a.no);
      if (b === undefined || b.status !== "live") return s;
      const needsGm = s.diSettings.rollbackNeedsGm;
      const rollback = { reason: a.reason.trim(), by: a.by, on: a.on,
        needsGm, signedBy: null, signedOn: null };
      return { ...s, diBatches: patch(s, a.no, (x) => ({ ...x, rollback,
        status: needsGm ? "pending" : "rolled-back",
        history: [...x.history, { on: a.on, by: a.by,
          what: "rollback-requested" as const },
        ...(needsGm ? [] : [{ on: a.on, by: a.by,
          what: "rolled-back" as const }])] })) };
    }
    case "di-rollback-sign": {
      if (a.role !== "gm") return s;
      const b = s.diBatches.find((x) => x.no === a.no);
      if (b === undefined || b.status !== "pending" ||
        b.rollback === null) return s;
      const rb = b.rollback;
      return { ...s, diBatches: patch(s, a.no, (x) => ({ ...x,
        status: "rolled-back",
        rollback: { ...rb, signedBy: a.by, signedOn: a.on },
        history: [...x.history, { on: a.on, by: a.by,
          what: "rollback-signed" as const }, { on: a.on, by: a.by,
          what: "rolled-back" as const }] })) };
    }
    case "di-rollback-cancel": {
      if (!isHrOrGm(a.role)) return s;
      const b = s.diBatches.find((x) => x.no === a.no);
      if (b === undefined || b.status !== "pending") return s;
      return { ...s, diBatches: patch(s, a.no, (x) => ({ ...x,
        status: "live", rollback: null,
        history: [...x.history, { on: a.on, by: a.by,
          what: "rollback-cancelled" as const }] })) };
    }
    case "di-settings": {
      if (!isHrOrGm(a.role)) return s;
      const extra = a.extraChecks ?? s.diSettings.extraChecks === true;
      if (a.rollbackNeedsGm === s.diSettings.rollbackNeedsGm &&
        extra === (s.diSettings.extraChecks === true) &&
        s.diSettings.version > 0) return s;
      return { ...s, diSettings: { version: s.diSettings.version + 1,
        rollbackNeedsGm: a.rollbackNeedsGm, extraChecks: extra, by: a.by,
        on: a.on } };
    }
  }
}

/** Batches waiting for the General manager's sign off. */
export const pendingOf = (s: Pick<DataImportSlice, "diBatches">):
  ImportBatch[] => s.diBatches.filter((b) => b.status === "pending");
