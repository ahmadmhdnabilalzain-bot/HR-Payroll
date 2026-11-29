import type { CompanyKey } from "../crypto/keyring";
import type { LedgerFils } from "@payroll/engine";

/** Who writes, when, and with which key (for sealed detail). */
export interface JournalWriter {
  companyId: string;
  /** The user whose action this is; stored as `created_by`. */
  userId: string;
  at: string;
  newId: () => string;
  /** The company data key; needed only to seal a detail text. */
  key?: CompanyKey;
}

export interface JournalLineIn {
  accountCode: string;
  debit: LedgerFils;
  credit: LedgerFils;
  /** Default: the journal's own source. */
  sourceType?: string;
  sourceId?: string;
  departmentId?: string | null;
  /** An opaque reference, never a name; refused on a pay line. */
  employeeRef?: string | null;
  projectId?: string | null;
  businessLine?: string | null;
  taxCode?: string | null;
  vatAmount?: LedgerFils | null;
  taxDecidedBy?: string | null;
}

export type JournalOrigin = "system" | "manual";

/** A journal ready to write: dates and placement are already decided. */
export interface JournalIn {
  entityId: string;
  series: string;
  entryDate: string;
  postingDate: string;
  originalPeriod: string | null;
  origin: JournalOrigin;
  sourceType: string;
  sourceId: string;
  ruleId?: string | null;
  ruleVersion?: number | null;
  reversesId?: string | null;
  memo?: string | null;
  fileIds?: readonly string[];
  preparedBy?: string | null;
  signedOffBy?: string | null;
  lines: readonly JournalLineIn[];
  /** Sealed with the company key; its digest goes into the hash. */
  detail?: string | null;
}

export interface PostedJournal {
  id: string;
  series: string;
  number: bigint;
  chainSeq: bigint;
  hash: string;
  prevHash: string;
  totalDebit: LedgerFils;
  lineCount: number;
  postingDate: string;
}
