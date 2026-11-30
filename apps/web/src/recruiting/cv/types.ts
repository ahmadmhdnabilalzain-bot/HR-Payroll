/**
 * What the rule-based CV reader gives back. Every field carries the
 * rule that produced it and the piece of text it read, so a person can
 * check it against the CV before saving. No field is a judgement.
 */

/** The rules, in the order the screen lists them. */
export type CvRule = "name" | "email" | "phone" | "years" | "skills" |
  "education";

export const CV_RULES: readonly CvRule[] = ["name", "email", "phone",
  "years", "skills", "education"];

/** Highest level named in the text; "none" when none is named. */
export type EduLevel = "doctorate" | "master" | "bachelor" | "diploma" |
  "none";

export const EDU_LEVELS: readonly EduLevel[] = ["doctorate", "master",
  "bachelor", "diploma", "none"];

export interface CvField<T> {
  value: T;
  /** The text the rule matched, or null when nothing matched. */
  evidence: string | null;
}

export interface CvRead {
  name: CvField<string>;
  email: CvField<string>;
  phone: CvField<string>;
  /** Whole years; 0 when no number is followed by years or yrs. */
  years: CvField<number>;
  /** Skills from the role's list, in the list's order. */
  skills: CvField<string[]>;
  education: CvField<EduLevel>;
}

/** The fields a person saves with a candidate (after checking them). */
export interface CvFields {
  years: number;
  skills: string[];
  education: EduLevel;
}
