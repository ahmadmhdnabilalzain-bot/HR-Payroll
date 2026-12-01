import { minuteText } from "../minute-text";
import type {
  ClockKind, ClockPhase, Locale, ShiftView, TodayView,
} from "../views";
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

/** The shift line's keys; they live in en-clock.ts, not VIEWMODEL_KEYS. */
export type ShiftKey = "today.shift.line" | "today.shift.lineNoBreak"
  | "today.shift.rest";

/** Catalogue keys of the demo roster's shifts (en-clock and ar-clock). */
export type ShiftNameKey = "shift.sh-hq" | "shift.sh-branch"
  | "shift.sh-it-night" | "shift.sh-late" | "shift.sh-night";

const SHIFT_NAME: Record<string, ShiftNameKey> = {
  "sh-hq": "shift.sh-hq",
  "sh-branch": "shift.sh-branch",
  "sh-it-night": "shift.sh-it-night",
  "sh-late": "shift.sh-late",
  "sh-night": "shift.sh-night",
};

export interface ShiftText {
  key: ShiftKey;
  params: Record<string, string | number>;
  /** The shift's catalogue name, or null when the id is unknown. */
  name: ShiftNameKey | null;
}

/**
 * "Day shift, 08:00 to 17:00, 60 min break", or "Rest day" when there
 * is no shift. The caller translates `key` with `params`.
 */
export function shiftText(shift: ShiftView | null): ShiftText {
  if (shift === null) {
    return { key: "today.shift.rest", params: {}, name: null };
  }
  const { breakMinutes } = shift;
  if (!Number.isInteger(breakMinutes) || breakMinutes < 0) {
    throw new RangeError(`shiftText: bad break: ${breakMinutes}`);
  }
  const base = { label: shift.label, start: minuteText(shift.start),
    end: minuteText(shift.end) };
  const name = SHIFT_NAME[shift.id] ?? null;
  return breakMinutes > 0
    ? { key: "today.shift.line", params: { ...base, breakMinutes },
      name }
    : { key: "today.shift.lineNoBreak", params: base, name };
}

export interface ClockCard {
  primary: { kind: ClockKind; label: KeyText } | null;
  secondary: { kind: ClockKind; label: KeyText }[];
  workedText: string;
  phase: KeyText;
  shift: ShiftText;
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
    shift: shiftText(today.shift),
  };
}
