import type { T } from "../i18n/t";

/**
 * The prepared resignation letter: one catalogue message with the
 * person's facts filled in (resign.letterBody, en and ar). The company
 * name and the addressee come from the data, never from here. The text
 * is the starting point: the person may edit it, and what they send is
 * kept with the request (state.ts) and printed as it stands.
 */
export interface LetterVars {
  /** The day notice is given, as a date in words. */
  date: string;
  /** The person the letter is addressed to, and their role. */
  to: string;
  toRole: string;
  company: string;
  /** The writer's job title, name and staff number. */
  role: string;
  name: string;
  number: string;
  days: number;
  /** The last working day, as a date in words. */
  lastDay: string;
  reason: string;
}

export function templateText(t: T, v: LetterVars): string {
  const reason = v.reason.trim() === "" ? ""
    : t("resign.letterReason", { reason: v.reason.trim() }) + "\n\n";
  return t("resign.letterBody", { date: v.date, to: v.to,
    toRole: v.toRole, company: v.company, role: v.role, name: v.name,
    number: v.number, days: v.days, lastDay: v.lastDay,
    reasonLine: reason });
}

/** The letter's paragraphs and lines for a document: blank lines
 * between paragraphs are dropped, each line stands on its own. */
export function letterLines(text: string): string[] {
  return text.split("\n").map((x) => x.trimEnd())
    .filter((x) => x.trim() !== "");
}
