import type {
  ColumnMapping,
  ImportFinding,
  ImportKind,
} from "@payroll/contract";
import type { ImportRefs } from "./refs";
import { colOf, fieldOf, finding, type ReadRow, type Value } from
  "./validate-read";

/** A row to apply (internal; never serialised to a response). */
export interface PlannedRow {
  row: number;
  action: "create" | "update" | "skip";
  entityKey: string;
  entityId: string | null;
  values: Record<string, Value>;
  /** leave-balances: the adjustment in days. */
  delta?: number;
  /** salaries: the group's components (amounts in fils). */
  components?: { code: string; label: string; amount: bigint;
    sifBucket: string }[];
}

export interface Validation {
  findings: ImportFinding[];
  plan: PlannedRow[];
}

/** The accumulator each kind's rules write to. */
export interface Acc extends Validation {
  kind: ImportKind;
  m: ColumnMapping;
  refs: ImportRefs;
}

export function addFinding(a: Acc, r: ReadRow, key: string | null,
  code: ImportFinding["code"], severity: "error" | "warning",
  message: string): void {
  a.findings.push(finding(r.row, key === null ? null : colOf(a.m, key),
    key === null ? null : fieldOf(a.kind, key), code, severity, message));
  if (severity === "error") r.hasError = true;
}

