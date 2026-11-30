import { addDays, parseIsoDate } from "../dates";
import { EngineError } from "../errors";
import { LABOUR_SOURCES } from "./sources";
import {
  labourPack,
  notComputedKey,
  numOf,
  REMINDER_LABEL,
  ruleOf,
  WORDING_READ,
  type NotComputed,
} from "./common";
import { TraceBuilder } from "../trace";
import type { Traced } from "../trace-types";
import type { RulePack } from "../rules/types";

export type ReminderKind =
  | "work-permit-application"
  | "work-permit-renewal"
  | "transfer-permit-application";

/** One dated reminder. It is the company's own, never a filing. */
export interface HireReminder {
  kind: ReminderKind;
  /** The date the reminder is set for. */
  date: string;
  text: string;
  label: string;
  wording: string;
  sourceId: string;
  sourceUrl: string;
  condition: string;
}

export interface HireReminderInput {
  /** Entry into the country, or the change of status. */
  entryOrStatusChangeDate: string | null;
  /** The work permit's expiry date, to set the renewal reminder. */
  permitExpiryDate?: string | null;
  /** The cancellation of the previous work permit (a transfer). */
  cancellationDate?: string | null;
}

export interface HireReminders {
  reminders: HireReminder[];
  /** Hire steps with no confirmed number of days. */
  notComputed: Record<string, NotComputed>;
}

const UNCONFIRMED = ["hirePermitAfterOfferDays", "hireMedicalTestDays",
  "hireEmiratesIdDays", "hireWpsSetupDays"] as const;

function item(kind: ReminderKind, date: string, sourceId: string,
  condition: string, what: string): HireReminder {
  const source = LABOUR_SOURCES[sourceId];
  if (source === undefined) {
    throw new EngineError("UNKNOWN_SOURCE", `unknown ${sourceId}`,
      { id: sourceId });
  }
  return { kind, date, label: REMINDER_LABEL, wording: WORDING_READ,
    text: `As we read it, ${what} (${condition}).`, sourceId,
    sourceUrl: source.url, condition };
}

function check(input: HireReminderInput): void {
  const dates: [string, string | null | undefined][] = [
    ["entryOrStatusChangeDate", input.entryOrStatusChangeDate],
    ["permitExpiryDate", input.permitExpiryDate],
    ["cancellationDate", input.cancellationDate]];
  for (const [field, v] of dates) {
    if (v !== null && v !== undefined) parseIsoDate(v, field);
  }
}

function permitItems(pack: RulePack, input: HireReminderInput,
  t: TraceBuilder, out: HireReminder[]): void {
  const entry = input.entryOrStatusChangeDate;
  if (entry !== null) {
    const days = numOf(pack, "hirePermitApplyWithinDays");
    const date = addDays(entry, days.v);
    out.push(item("work-permit-application", date, "LR_S22_C4",
      "MOHRE service condition 4",
      `the work permit application is due within ${days.v} days of ` +
      "entry or change of status"));
    t.add({ id: "labour.hire.permit", label: "Permit application reminder",
      formula: "entry or status change date + days", inputs: { entry },
      result: date, rules: [days.rule, ruleOf(pack, "hireDayCountRule")] });
  }
  const expiry = input.permitExpiryDate ?? null;
  if (expiry !== null) {
    const days = numOf(pack, "hirePermitRenewFromDaysBeforeExpiry");
    const date = addDays(expiry, -days.v);
    out.push(item("work-permit-renewal", date, "LR_S22_C4",
      "MOHRE service condition 4 and renewal text",
      `the work permit may be renewed from ${days.v} days before expiry`));
    t.add({ id: "labour.hire.renewal", label: "Renewal window opens",
      formula: "permit expiry date - days", inputs: { expiry },
      result: date, rules: [days.rule] });
  }
}

function transferItem(pack: RulePack, input: HireReminderInput,
  t: TraceBuilder, out: HireReminder[]): void {
  const cancelled = input.cancellationDate ?? null;
  if (cancelled === null) return;
  const days = numOf(pack, "hireTransferApplyWithinDaysOfCancellation");
  const date = addDays(cancelled, days.v);
  out.push(item("transfer-permit-application", date, "LR_S23_C7",
    "MOHRE transfer service condition 7",
    `the application for a new work permit is due within ${days.v} ` +
    "days of the cancellation of the previous one"));
  t.add({ id: "labour.hire.transfer", label: "Transfer application " +
    "reminder", formula: "cancellation date + days",
    inputs: { cancelled }, result: date, rules: [days.rule] });
}

/**
 * Dated reminders for a new hire from the three confirmed day counts
 * of the MOHRE service pages. They are the company's own reminders and
 * never a filing. Permit-after-offer, medical, Emirates ID and WPS
 * set-up have no confirmed number and come back as not computed.
 */
export function hireReminders(
  input: HireReminderInput,
): Traced<HireReminders> {
  check(input);
  const on = input.entryOrStatusChangeDate ?? input.cancellationDate ??
    input.permitExpiryDate ?? null;
  if (on === null) {
    throw new EngineError("HIRE_DATE_REQUIRED",
      "give an entry, cancellation or expiry date", {});
  }
  const pack = labourPack(on);
  const t = new TraceBuilder();
  const reminders: HireReminder[] = [];
  permitItems(pack, input, t, reminders);
  transferItem(pack, input, t, reminders);
  reminders.sort((a, b) => a.date.localeCompare(b.date));
  const notComputed: Record<string, NotComputed> = {};
  for (const key of UNCONFIRMED) notComputed[key] = notComputedKey(key);
  return { value: { reminders, notComputed }, trace: t.lines() };
}
