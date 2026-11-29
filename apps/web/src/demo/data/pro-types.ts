import type {
  ProAskKind,
  ProCompany,
  ProFeeKind,
  ProStep,
  ProUrgency,
  RequiredDoc,
} from "@payroll/demo-data";
import type { ExpiryRow } from "./expiry-types";

/**
 * The PRO desk as the screens read it. Built in pro.ts, which only
 * adapter.ts imports; the package's shapes are re-exported as types.
 */
export type {
  ProAskKind,
  ProCompany,
  ProFeeKind,
  ProStep,
  ProUrgency,
  RequiredDoc,
};

export interface ProData {
  directory: readonly ProCompany[];
  defaultId: string;
  suggest(kind: ExpiryRow["kind"], assignedId: string): ProCompany;
  requestType(kind: ExpiryRow["kind"]): string;
  issueDate(row: ExpiryRow): string;
  urgency(daysLeft: number): ProUrgency;
  urgencyWord: Record<ProUrgency, string>;
  deadline(row: ExpiryRow): string;
  requiredDocs(row: ExpiryRow): RequiredDoc[];
  steps: readonly ProStep[];
  stepWord: Record<ProStep, string>;
  askWord: Record<ProAskKind, string>;
  feeKinds: readonly ProFeeKind[];
  feeWord: Record<ProFeeKind, string>;
  isHigh(kind: ExpiryRow["kind"], total: bigint): boolean;
  range(kind: ExpiryRow["kind"]): bigint;
  token(rowId: string, seq: number): string;
  reference(seq: number): string;
  note: string;
}
