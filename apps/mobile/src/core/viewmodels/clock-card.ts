import type { ClockKind, ClockPhase, Locale, TodayView } from "../views";
import { keyText, type KeyText, type ViewKey } from "./keys";

const ACTION: Record<ClockKind, ViewKey> = {
  "in": "today.clockIn",
  "out": "today.clockOut",
  "break-start": "today.breakStart",
  "break-end": "today.breakEnd",
};

const PHASE: Record<ClockPhase, ViewKey> = {
  "not-in": "today.phase.notIn",
  "working": "today.phase.working",
  "on-break": "today.phase.onBreak",
  "done": "today.phase.done",
};

const UNITS: Record<Locale, readonly [string, string]> = {
  en: ["h", "min"],
  ar: ["س", "د"],
};

/** 425 -> "7 h 05 min"; Western digits in both languages. */
export function workedText(minutes: number, locale: Locale): string {
  if (!Number.isInteger(minutes) || minutes < 0) {
    throw new RangeError(`workedText: bad minutes: ${minutes}`);
  }
  const [h, m] = UNITS[locale];
  const mm = String(minutes % 60).padStart(2, "0");
  return `${Math.floor(minutes / 60)} ${h} ${mm} ${m}`;
}

export interface ClockCard {
  primary: { kind: ClockKind; label: KeyText } | null;
  secondary: { kind: ClockKind; label: KeyText }[];
  workedText: string;
  phase: KeyText;
}

const action = (kind: ClockKind) =>
  ({ kind, label: keyText(ACTION[kind]) });

export function clockCard(today: TodayView, locale: Locale): ClockCard {
  const [first, ...rest] = today.next;
  return {
    primary: first === undefined ? null : action(first),
    secondary: rest.map(action),
    workedText: workedText(today.workedMinutes, locale),
    phase: keyText(PHASE[today.phase]),
  };
}
