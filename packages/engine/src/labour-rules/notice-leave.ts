import { addDays, parseIsoDate } from "../dates";
import { EngineError } from "../errors";
import { EMPLOYMENT_PACKS } from "../rules/employment-pack";
import { settlementDueDate } from "../employment/notice";
import { TraceBuilder } from "../trace";
import type { Traced } from "../trace-types";
import { labourPack, textOf } from "./common";

export interface NoticeWithLeaveInput {
  noticeGivenDate: string;
  /** Whole days of notice, as worked out for the exit. */
  noticeDays: number;
  /** The worker's scheduled return, when the worker is on leave. */
  scheduledReturnDate: string | null;
  /** A start date both parties agreed, instead of the day after. */
  agreedStartDate: string | null;
}

export type NoticeStartBasis =
  | "day-after-notice"
  | "day-after-scheduled-return"
  | "agreed-by-both-parties";

export interface NoticeWithLeave {
  startBasis: NoticeStartBasis;
  /** The first day of the notice period. */
  noticeStartDate: string;
  lastWorkingDate: string;
  settlementDueDate: string;
  wording: string;
}

const WORDING = "As we read it, if notice is given while the worker is " +
  "on leave, the notice " +
  "period starts the day after the scheduled return, unless both " +
  "sides agree otherwise (DL 33 Art 35). The text says \"leave\" and " +
  "does not list leave types.";

function check(input: NoticeWithLeaveInput): void {
  parseIsoDate(input.noticeGivenDate, "noticeGivenDate");
  if (!Number.isSafeInteger(input.noticeDays) || input.noticeDays < 0) {
    throw new EngineError("INVALID_NOTICE_DAYS",
      "noticeDays must be a whole number of at least 0",
      { value: String(input.noticeDays) });
  }
  const back = input.scheduledReturnDate;
  if (back !== null) {
    parseIsoDate(back, "scheduledReturnDate");
    if (back < input.noticeGivenDate) {
      throw new EngineError("RETURN_BEFORE_NOTICE",
        "the scheduled return is before the notice date",
        { noticeGivenDate: input.noticeGivenDate, scheduledReturnDate:
          back });
    }
  }
  const agreed = input.agreedStartDate;
  if (agreed !== null) {
    parseIsoDate(agreed, "agreedStartDate");
    if (agreed <= input.noticeGivenDate) {
      throw new EngineError("AGREED_START_NOT_AFTER_NOTICE",
        "an agreed start must be after the notice date",
        { noticeGivenDate: input.noticeGivenDate, agreedStartDate: agreed });
    }
  }
}

function startOf(input: NoticeWithLeaveInput): {
  basis: NoticeStartBasis; start: string } {
  if (input.agreedStartDate !== null) {
    return { basis: "agreed-by-both-parties", start: input.agreedStartDate };
  }
  if (input.scheduledReturnDate !== null) {
    return { basis: "day-after-scheduled-return",
      start: addDays(input.scheduledReturnDate, 1) };
  }
  return { basis: "day-after-notice",
    start: addDays(input.noticeGivenDate, 1) };
}

/**
 * Art 35: notice given during leave starts the day after the scheduled
 * return, unless both sides agree otherwise. With no leave it starts
 * the day after the notice, as `calculateNotice` counts it. The last
 * working date is the start plus the notice days, minus the first day
 * (the start itself when there are no notice days).
 */
export function noticeStartWithLeave(
  input: NoticeWithLeaveInput,
): Traced<NoticeWithLeave> {
  check(input);
  const pack = labourPack(input.noticeGivenDate);
  const rule = textOf(pack, "noticeStartAfterLeaveRule");
  const { basis, start } = startOf(input);
  // With no notice days there is no period: the last working date is
  // the start itself, never the day before it.
  const last = input.noticeDays === 0 ? start
    : addDays(start, input.noticeDays - 1);
  const due = settlementDueDate(last, EMPLOYMENT_PACKS);
  const t = new TraceBuilder();
  t.add({ id: "labour.notice.leave-start", label: "Notice start with leave",
    formula: "agreed start; else day after scheduled return; else day " +
      "after notice", inputs: { noticeGivenDate: input.noticeGivenDate,
      scheduledReturnDate: input.scheduledReturnDate ?? "not on leave",
      agreedStartDate: input.agreedStartDate ?? "none" },
    result: start, rules: [rule.rule] });
  for (const l of due.trace) t.add(l);
  return { value: { startBasis: basis, noticeStartDate: start,
    lastWorkingDate: last, settlementDueDate: due.value,
    wording: WORDING }, trace: t.lines() };
}
