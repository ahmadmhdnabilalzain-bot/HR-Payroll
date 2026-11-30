import type { Fils } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import type { Lang } from "../i18n/types";

/** What an answer builder reads: the records, the role, the language. */
export interface Ctx {
  d: DemoData;
  s: DemoState;
  role: Role;
  lang: Lang;
  /** The person the role stands for. */
  me: string;
}

/** A line of an answer: words, or an amount (drawn by <Money/>). */
export type Line =
  | { kind: "text"; text: string }
  | { kind: "money"; label: string; value: Fils };

/** A record the answer read, with the page that shows it. */
export interface RecordRef { label: string; href: string; detail?: string }

export interface Answer {
  ruleId: string;
  lines: Line[];
  records: RecordRef[];
  /** How it was worked out, one plain sentence each. */
  steps: string[];
}

export const text = (t: string): Line => ({ kind: "text", text: t });

/** The most records one answer lists (the rest are counted). */
export const SHOW = 6;
