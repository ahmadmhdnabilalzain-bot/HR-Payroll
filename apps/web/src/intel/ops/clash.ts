/**
 * The holiday, Ramadan and Friday-prayer clash checker (spec idea 5).
 * One pure function other modules call. It knows only what the company
 * has entered (register L05 to L07): with no record it says nothing.
 * UAE only: no foreign calendar, no nationality or culture input.
 */

export type ClashKind = "meeting" | "shift" | "deadline" | "drill";
export type ClashRule = "holiday" | "ramadan" | "friday-prayer" | "leave";

export interface ClashAsk {
  /** ISO date. */
  date: string;
  /** Local "HH:MM"; left out for a date-only item (a deadline). */
  start?: string | undefined;
  end?: string | undefined;
  kind: ClashKind;
  /** People involved: their booked leave is checked. */
  who?: readonly string[] | undefined;
}

export interface ClashRules {
  holidays: readonly { id?: string; date: string; name: string;
    source: string }[];
  /** The company-confirmed Ramadan range (the record Shifts keeps). */
  ramadan: { from: string; to: string } | null;
  /** Minutes the pack takes off the day in Ramadan. */
  ramadanCut: number;
  /** The normal end of the working day, "HH:MM". */
  dayEnd: string;
  prayer: { on: boolean; start: string; end: string };
  /** Booked leave. */
  leave: readonly { employeeId: string; startDate: string;
    endDate: string }[];
}

export interface ClashWarning {
  rule: ClashRule;
  /** One plain sentence, for the person choosing the date. */
  words: string;
  /** Where the fact comes from, shown beside the warning. */
  source: string;
  /** People on leave (rule "leave" only). */
  people?: string[];
}

export const minutesOf = (hm: string): number =>
  Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));

export const hmOf = (m: number): string =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60)
    .padStart(2, "0")}`;

const hoursWord = (min: number): string => {
  const h = min / 60;
  return `${String(h)} ${h === 1 ? "hour" : "hours"}`;
};

const isFriday = (iso: string): boolean =>
  new Date(`${iso}T00:00:00Z`).getUTCDay() === 5;

const validTime = (t: string | undefined): t is string =>
  t !== undefined && /^\d{2}:\d{2}$/.test(t);

export function checkClash(ask: ClashAsk, rules: ClashRules)
  : ClashWarning[] {
  const out: ClashWarning[] = [];
  const day = rules.holidays.find((h) => h.date === ask.date);
  if (day !== undefined) {
    out.push({ rule: "holiday", words: `${day.name} is on this date ` +
      "in the company's calendar.", source: `Entered by the company: ` +
      day.source });
  }
  const r = rules.ramadan;
  if (r !== null && ask.date >= r.from && ask.date <= r.to &&
    rules.ramadanCut > 0) {
    const reduced = minutesOf(rules.dayEnd) - rules.ramadanCut;
    const late = validTime(ask.end) && minutesOf(ask.end) > reduced;
    if (late || !validTime(ask.end)) {
      out.push({ rule: "ramadan", words: late
        ? `Ramadan hours apply: the working day ends at ${hmOf(reduced)}` +
          `, and this ends at ${ask.end ?? ""}.`
        : `Ramadan hours apply: the working day ends at ${hmOf(reduced)}.`,
      source: `Ramadan dates entered by the company (${r.from} to ` +
        `${r.to}); the cut of ${hoursWord(rules.ramadanCut)} is ` +
        "read from the rule pack (Cabinet Resolution 1/2022, Art 15(2))." });
    }
  }
  const p = rules.prayer;
  if (p.on && validTime(p.start) && validTime(p.end) && isFriday(ask.date) &&
    validTime(ask.start) && validTime(ask.end)) {
    const a = minutesOf(ask.start);
    const b = minutesOf(ask.end);
    if (a < minutesOf(p.end) && b > minutesOf(p.start)) {
      out.push({ rule: "friday-prayer", words: "This overlaps the Friday " +
        `prayer window (${p.start} to ${p.end}).`,
      source: "The company's own setting; it is not an official time." });
    }
  }
  const away = (ask.who ?? []).filter((id) => rules.leave.some((l) =>
    l.employeeId === id && l.startDate <= ask.date &&
    l.endDate >= ask.date));
  if (away.length > 0) {
    out.push({ rule: "leave", words: away.length === 1
      ? "One person invited is on booked leave that day."
      : `${String(away.length)} people invited are on booked leave ` +
        "that day.", source: "Booked leave in Time off.",
    people: [...away] });
  }
  return out;
}
