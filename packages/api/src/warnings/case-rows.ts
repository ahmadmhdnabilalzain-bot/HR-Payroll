import type {
  WarningCase,
  WarningSanction,
} from "@payroll/contract";
import { imposeLeft, SUSPENSION_SOURCE, type SanctionKind }
  from "@payroll/engine";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";

export interface CaseRow {
  id: string; reference: string; employee_id: string;
  rule_id: WarningCase["ruleId"]; rung: WarningCase["rung"];
  next_rung: WarningCase["nextRung"]; ladder_ended: boolean;
  evidence: string[]; threshold: number; window_days: number;
  status: WarningCase["status"]; booked_on: string; booked_by: string;
  letter_en: string; letter_ar: string; edited: boolean; reason: string;
  statement_text: string | null; statement_on: string | null;
  statement_by: string | null; statement_for_person: boolean | null;
  issued_on: string | null; grievance_text: string | null;
  grievance_on: string | null; grievance_by: string | null;
  outcome_text: string | null; outcome_on: string | null;
  outcome_by: string | null; created_at: string;
}

interface SanctionRow {
  kind: SanctionKind; days: number | null; note: string | null;
  check_status: "checked" | "not-computed" | "not-applicable";
  limit_days: number | null; limit_source: "quoted-law" |
    "entered-by-hr" | null; check_reason: string | null;
  entered_by: string; entered_at: string;
}

interface EventRow { kind: WarningCase["events"][number]["kind"];
  on_date: string; by_user: string }

export async function caseRow(tx: Db, companyId: string, id: string,
  lock = false): Promise<CaseRow> {
  const [r] = await tx.query<CaseRow>(
    `SELECT * FROM warning_cases WHERE company_id = $1 AND id = $2
     ${lock ? "FOR UPDATE" : ""}`, [companyId, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

const AMOUNT_REASON = { deduction: "deduction-amount-open",
  suspension: "suspension-pay-open",
  dismissal: "dismissal-through-exit" } as const;

/** The stored check, as read back: nothing is recomputed. */
export function sanctionView(s: SanctionRow): WarningSanction {
  return { kind: s.kind, days: s.days, note: s.note,
    check: { status: s.check_status, over: false,
      limitDays: s.limit_days, limitSource: s.limit_source,
      limitSourceText: s.limit_source === "quoted-law"
        ? SUSPENSION_SOURCE : null,
      reason: s.check_reason as WarningSanction["check"]["reason"],
      amount: { status: "not-computed",
        reason: AMOUNT_REASON[s.kind] } },
    enteredBy: s.entered_by, enteredAt: s.entered_at };
}

/** The full case: its sanction and events attached. */
export async function toCase(tx: Db, companyId: string, r: CaseRow,
  imposeDays: number, today: string): Promise<WarningCase> {
  const [s] = await tx.query<SanctionRow>(
    `SELECT * FROM warning_sanctions WHERE company_id = $1
     AND case_id = $2`, [companyId, r.id]);
  const ev = await tx.query<EventRow>(
    `SELECT kind, on_date, by_user FROM warning_case_events
     WHERE company_id = $1 AND case_id = $2 ORDER BY seq`,
    [companyId, r.id]);
  return { id: r.id, reference: r.reference, employeeId: r.employee_id,
    ruleId: r.rule_id, rung: r.rung, nextRung: r.next_rung,
    ladderEnded: r.ladder_ended, evidence: r.evidence,
    threshold: r.threshold, windowDays: r.window_days, status: r.status,
    bookedOn: r.booked_on, bookedBy: r.booked_by,
    letter: { en: r.letter_en, ar: r.letter_ar }, edited: r.edited,
    reason: r.reason,
    statement: r.statement_text === null ? null : {
      text: r.statement_text, on: r.statement_on!, by: r.statement_by!,
      forPerson: r.statement_for_person === true },
    issuedOn: r.issued_on,
    grievance: r.grievance_text === null ? null : {
      text: r.grievance_text, on: r.grievance_on!, by: r.grievance_by! },
    outcome: r.outcome_text === null ? null : {
      text: r.outcome_text, on: r.outcome_on!, by: r.outcome_by! },
    sanction: s === undefined ? null : sanctionView(s),
    imposeLeft: imposeLeft(r.statement_on, imposeDays, today),
    events: ev.map((e) => ({ kind: e.kind, on: e.on_date,
      by: e.by_user })), createdAt: r.created_at };
}

/** Appends one event under the case's row lock. */
export async function addEvent(tx: Db, companyId: string, caseId: string,
  newId: () => string, kind: EventRow["kind"], on: string, by: string,
  at: string): Promise<void> {
  await tx.query(
    `INSERT INTO warning_case_events (id, company_id, case_id, seq, kind,
       on_date, by_user, at)
     SELECT $1, $2, $3, coalesce(max(seq), 0) + 1, $4, $5, $6, $7
     FROM warning_case_events WHERE company_id = $2 AND case_id = $3`,
    [newId(), companyId, caseId, kind, on, by, at]);
}
