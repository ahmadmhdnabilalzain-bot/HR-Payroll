import { parseIsoDate } from "../dates";
import { EngineError } from "../errors";
import { addMonthsClamped } from "../employment/calendar";
import { TraceBuilder } from "../trace";
import type { Traced } from "../trace-types";
import {
  notComputedKey,
  numOf,
  packOrNotComputed,
  textOf,
  type NotComputed,
} from "./common";

export type RetentionDue = { computed: true; dueDate: string } |
  NotComputed;

/**
 * When a candidate's data is due for review, from the last activity and
 * the client's own period in months. UAE law sets no number for
 * applicant data (PDPL Art 5(7)), so with no client period it is not
 * computed.
 */
export function retentionDue(
  lastActivityDate: string,
  clientMonths: number | null,
): Traced<RetentionDue> {
  parseIsoDate(lastActivityDate, "lastActivityDate");
  const pack = packOrNotComputed(lastActivityDate);
  const t = new TraceBuilder();
  if ("reason" in pack) {
    t.add({ id: "labour.retention.due", label: "Candidate data retention",
      formula: "client period in months; none is set by law",
      inputs: { lastActivityDate }, result: "not computed", rules: [] });
    return { value: pack, trace: t.lines() };
  }
  const rule = textOf(pack, "retentionApplicantRule");
  if (clientMonths === null) {
    t.add({ id: "labour.retention.due", label: "Candidate data retention",
      formula: "client period in months; none is set by law",
      inputs: { lastActivityDate, clientMonths: "not set" },
      result: "not computed", rules: [rule.rule] });
    return { value: notComputedKey("retentionApplicantMonths"),
      trace: t.lines() };
  }
  if (!Number.isSafeInteger(clientMonths) || clientMonths < 1) {
    throw new EngineError("INVALID_MONTHS",
      "the client period must be a whole number of months, 1 or more",
      { value: String(clientMonths) });
  }
  const dueDate = addMonthsClamped(lastActivityDate, clientMonths);
  t.add({ id: "labour.retention.due", label: "Candidate data retention",
    formula: "last activity date + the client's months (clamped)",
    inputs: { lastActivityDate, clientMonths: String(clientMonths) },
    result: dueDate, rules: [rule.rule] });
  return { value: { computed: true, dueDate }, trace: t.lines() };
}

export interface EmployeeFileKeep {
  /** Information: DL 33 Art 13(1), at least two years after service. */
  keepUntilAtLeast: string;
  minYears: number;
  wording: string;
  computed?: true;
}

const KEEP_WORDING = "As we read it, DL 33 Art 13(1): the worker's file " +
  "is kept at least two years after the end of service. This is " +
  "information about employee files, not applicant data.";

/** The earliest date an employee file may go, as information only. */
export function employeeFileKeepUntil(endOfServiceDate: string):
  Traced<EmployeeFileKeep | NotComputed> {
  parseIsoDate(endOfServiceDate, "endOfServiceDate");
  const pack = packOrNotComputed(endOfServiceDate);
  if ("reason" in pack) {
    const n = new TraceBuilder();
    n.add({ id: "labour.retention.employee-file", label: "Employee file",
      formula: "end of service + minimum years (information)",
      inputs: { endOfServiceDate }, result: "not computed", rules: [] });
    return { value: pack, trace: n.lines() };
  }
  const years = numOf(pack, "retentionEmployeeFileMinYears");
  const date = addMonthsClamped(endOfServiceDate, years.v * 12);
  const t = new TraceBuilder();
  t.add({ id: "labour.retention.employee-file", label: "Employee file",
    formula: "end of service + minimum years (information)",
    inputs: { endOfServiceDate }, result: date, rules: [years.rule] });
  return { value: { keepUntilAtLeast: date, minYears: years.v,
    wording: KEEP_WORDING }, trace: t.lines() };
}
