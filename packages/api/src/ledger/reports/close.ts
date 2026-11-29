import {
  buildChecklist,
  vatState,
  type CheckItem,
  type PeriodStatus,
  type TaxTreatment,
  type VatLineFact,
  type VatState,
} from "@payroll/engine";
import type { Db } from "../../db/db";
import { UNPOSTED_EVENT } from "../posting-run";
import { statusOf } from "../periods";
import { stampOf, type Stamped } from "./read";
import { accountSums, loadFacts } from "./sums";
import type { ReportScope } from "./scope";

/**
 * A place that can count unreconciled statement lines. The ledger
 * holds none today (reconciliation matches in the web demo and posts
 * through events), so the default answers null and the checklist says
 * "not available" rather than a count of zero.
 */
export interface StatementLineSource {
  unreconciled(tx: Db, companyId: string, entityId: string,
    period: string): Promise<number | null>;
}

export const NO_STATEMENT_LINES: StatementLineSource = {
  unreconciled: () => Promise.resolve(null) };

export interface CloseResult extends Stamped {
  period: string;
  periodStatus: PeriodStatus;
  items: CheckItem[];
  vat: VatState;
}

/** First and last day of "YYYY-MM". */
function monthBounds(period: string): { start: string; end: string } {
  const y = Number(period.slice(0, 4));
  const m = Number(period.slice(5, 7));
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { start: `${period}-01`,
    end: `${period}-${String(last).padStart(2, "0")}` };
}

const one = async (s: ReportScope, sql: string, args: unknown[])
  : Promise<number> => {
  const [r] = await s.tx.query<{ n: string }>(sql, args);
  return Number(r!.n);
};

interface VatRow {
  id: string;
  direction: VatLineFact["direction"];
  treatment: TaxTreatment;
  side: "debit" | "credit";
  signed: string;
  vat: string;
  decided: boolean;
}

async function vatLines(s: ReportScope, start: string, end: string)
  : Promise<VatLineFact[]> {
  const rows = await s.tx.query<VatRow>(
    `SELECT l.journal_id::text || ':' || l.line_no::text AS id,
       t.direction, t.treatment,
       CASE WHEN l.debit > 0 THEN 'debit' ELSE 'credit' END AS side,
       (l.debit - l.credit)::text AS signed,
       COALESCE(l.vat_amount, 0)::text AS vat,
       l.tax_decided_by IS NOT NULL AS decided
     FROM journal_lines l
     JOIN journals j ON j.company_id = l.company_id AND j.id = l.journal_id
     JOIN tax_codes t ON t.company_id = l.company_id AND t.code = l.tax_code
     WHERE l.company_id = $1 AND l.entity_id = $2 AND j.chain_seq <= $3
       AND j.posting_date BETWEEN $4::date AND $5::date`,
    [s.p.companyId, s.p.entityId, s.head.seq, start, end]);
  return rows.map((r) => ({ id: r.id, direction: r.direction,
    side: r.side, treatment: r.treatment, signed: BigInt(r.signed),
    vat: BigInt(r.vat), decided: r.decided }));
}

/** Clearing accounts that block the close and sit on the wrong side. */
async function wrongSideCount(s: ReportScope, end: string)
  : Promise<number | null> {
  const facts = (await loadFacts(s)).filter((f) =>
    f.wrongSide === "block-close");
  if (facts.length === 0) return 0;
  const sums = await accountSums(s, { from: null, to: end }, {},
    facts.map((f) => f.code));
  let n = 0;
  for (const f of facts) {
    const x = sums.find((y) => y.code === f.code);
    if (x === undefined) continue;
    if (x.maskedBefore + x.maskedIn > 0) return null;
    const net = x.openingDebit - x.openingCredit + x.debit - x.credit;
    if (f.normalSide === "debit" ? net < 0n : net > 0n) n += 1;
  }
  return n;
}

/**
 * The period close checklist: counts of what is open, as facts. It
 * never says a period may close; a close needs two people (spec 3.11).
 */
export async function closeChecklist(s: ReportScope, period: string,
  lines: StatementLineSource = NO_STATEMENT_LINES,
  provisionDifferences: number | null = null): Promise<CloseResult> {
  const { start, end } = monthBounds(period);
  const [c, e] = [s.p.companyId, s.p.entityId];
  const [year, month] = [Number(period.slice(0, 4)),
    Number(period.slice(5, 7))];
  const facts = {
    unpostedEvents: await one(s,
      `SELECT count(*)::text AS n FROM posting_events e
       WHERE e.company_id = $1 AND e.entity_id = $2
         AND e.entry_date <= $3::date AND ${UNPOSTED_EVENT}`,
      [c, e, end]),
    openExceptions: await one(s,
      `SELECT count(*)::text AS n FROM posting_exceptions x
       JOIN posting_events e ON e.company_id = x.company_id
         AND e.id = x.event_id
       WHERE x.company_id = $1 AND x.entity_id = $2
         AND x.status = 'open' AND e.entry_date <= $3::date`, [c, e, end]),
    waitingDrafts: await one(s,
      `SELECT count(*)::text AS n FROM journal_drafts
       WHERE company_id = $1 AND entity_id = $2
         AND status IN ('prepared', 'signed-off')`, [c, e]),
    waitingCloses: await one(s,
      `SELECT count(*)::text AS n FROM period_close_requests
       WHERE company_id = $1 AND entity_id = $2 AND status = 'requested'
         AND period_year = $3 AND period_month = $4`,
      [c, e, year, month]),
    lockExceptions: await one(s,
      `SELECT count(*)::text AS n FROM lock_exceptions
       WHERE company_id = $1 AND entity_id = $2
         AND status IN ('requested', 'signed-off')
         AND period_year = $3 AND period_month = $4`,
      [c, e, year, month]),
    clearingWrongSide: await wrongSideCount(s, end),
    statementLines: await lines.unreconciled(s.tx, c, e, period),
    provisionDifferences,
    vat: vatState({ mode: s.mode, emirate: s.emirate, periodStart: start,
      periodEnd: end, lines: await vatLines(s, start, end) }),
  };
  return { ...stampOf(s), period,
    periodStatus: await statusOf(s.tx, c, e, period),
    items: buildChecklist(facts), vat: facts.vat };
}
