import { CodedError } from "../../coded-error";
import type { Db } from "../../db/db";
import type { Principal } from "../principal";

/** Before every date: the opening of a report with no `from`. */
const EPOCH = "0001-01-01";

/**
 * What one report reads: the entity, the reader, and the ledger head at
 * the moment of reading. Every query filters `chain_seq <= head.seq`, so
 * figures that sit side by side in one report cannot disagree because a
 * journal landed between two queries (spec 3.13: as-of and chain head
 * in the footer).
 */
export interface ReportScope {
  tx: Db;
  p: Principal;
  head: { seq: number; hash: string };
  /** The reader holds view-pay-cost (the grant; an owner is no exception). */
  canSeePay: boolean;
  /** The application clock, ISO instant. */
  now: string;
  /** Today in Asia/Dubai, "YYYY-MM-DD". */
  today: string;
  mode: "sub-ledger" | "books";
  emirate: string | null;
}

export async function openScope(tx: Db, p: Principal, now: string,
  today: string): Promise<ReportScope> {
  const [h] = await tx.query<{ seq: string; hash: string }>(
    `SELECT seq::text AS seq, hash FROM ledger_heads
     WHERE company_id = $1 AND entity_id = $2`, [p.companyId, p.entityId]);
  const [e] = await tx.query<{ mode: "sub-ledger" | "books";
    emirate: string | null }>(
    `SELECT mode, emirate FROM ledger_entities
     WHERE company_id = $1 AND id = $2`, [p.companyId, p.entityId]);
  return { tx, p, now, today, mode: e!.mode, emirate: e!.emirate,
    head: h === undefined ? { seq: 0, hash: "0".repeat(64) }
      : { seq: Number(h.seq), hash: h.hash },
    canSeePay: p.grants.has("view-pay-cost") };
}

/** The window a report reads; `from` null means from the beginning. */
export interface Window {
  from: string | null;
  to: string;
}

export function windowOf(s: ReportScope, from: string | undefined,
  to: string | undefined): Window {
  const end = to ?? s.today;
  if (from !== undefined && from > end) {
    throw new CodedError("REPORT_RANGE", "The start is after the end",
      { from, to: end });
  }
  return { from: from ?? null, to: end };
}

export const fromOf = (w: Window): string => w.from ?? EPOCH;

/** Dimension filters a report may carry. */
export interface DimFilter {
  departmentId?: string | undefined;
  projectId?: string | undefined;
  businessLine?: string | undefined;
}

/** Builds a WHERE tail with positional parameters after the fixed ones. */
export class Where {
  readonly args: unknown[];
  private readonly parts: string[] = [];

  /** `$1` company, `$2` entity, `$3` head seq are fixed. */
  constructor(s: ReportScope) {
    this.args = [s.p.companyId, s.p.entityId, s.head.seq];
  }

  add(sql: (ref: string) => string, value: unknown): this {
    this.args.push(value);
    this.parts.push(sql(`$${this.args.length}`));
    return this;
  }

  raw(sql: string): this {
    this.parts.push(sql);
    return this;
  }

  dims(d: DimFilter): this {
    if (d.departmentId !== undefined) {
      this.add((r) => `l.department_id = ${r}::uuid`, d.departmentId);
    }
    if (d.projectId !== undefined) {
      this.add((r) => `l.project_id = ${r}::uuid`, d.projectId);
    }
    if (d.businessLine !== undefined) {
      this.add((r) => `l.business_line = ${r}`, d.businessLine);
    }
    return this;
  }

  get sql(): string {
    return ["l.company_id = $1", "l.entity_id = $2", "j.chain_seq <= $3",
      ...this.parts].join(" AND ");
  }
}

/** Joins a line to its journal; every report reads through this. */
export const LINES = `journal_lines l
  JOIN journals j ON j.company_id = l.company_id AND j.id = l.journal_id
    AND j.entity_id = l.entity_id`;

/**
 * True for a line whose journal holds a pay-confidential line, when
 * the reader may not see pay: the same rule as the journal list's
 * `masked` flag. A reader with the grant never has a hidden line.
 */
export function hiddenExpr(s: ReportScope): string {
  return s.canSeePay ? "false" : `EXISTS (SELECT 1 FROM journal_lines pl
    WHERE pl.company_id = l.company_id AND pl.journal_id = l.journal_id
      AND pl.account_class = 'pay-confidential')`;
}
