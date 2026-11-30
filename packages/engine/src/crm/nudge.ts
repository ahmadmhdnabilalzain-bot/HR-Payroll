import { addDays } from "./dates";

export type NudgeWhy =
  | "disabled"
  | "not-sent"
  | "answered"
  | "max"
  | "waiting"
  | "due";

/**
 * Follow-up schedule for an unanswered sent quote: first nudge afterDays
 * after sending, then everyDays after the LAST logged nudge, up to max.
 */
export function nudgeSchedule(
  q: {
    sentOn: string | null;
    answeredOn: string | null;
    nudges: readonly string[];
    state: string;
  },
  rule: {
    enabled: boolean;
    afterDays: number;
    everyDays: number;
    max: number;
  },
  today: string,
): { due: boolean; n: number; nextOn: string | null; why: NudgeWhy } {
  const n = q.nudges.length;
  const stop = (why: NudgeWhy) => ({ due: false, n, nextOn: null, why });
  if (!rule.enabled) return stop("disabled");
  if (q.state !== "sent" || q.sentOn === null) return stop("not-sent");
  if (q.answeredOn !== null) return stop("answered");
  if (n >= rule.max) return stop("max");
  const last = n === 0 ? null : [...q.nudges].sort()[n - 1];
  const nextOn =
    last === null || last === undefined
      ? addDays(q.sentOn, rule.afterDays)
      : addDays(last, rule.everyDays);
  const due = today >= nextOn;
  return { due, n, nextOn, why: due ? "due" : "waiting" };
}
