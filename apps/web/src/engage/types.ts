/**
 * The vocabulary of the Engagement module: surveys the company builds
 * and recognition posts between colleagues. Plain data only; the rules
 * live in model.ts, results.ts and validate.ts, the screens in the
 * `.tsx` files, the state in state.ts. Where to look: docs/verification/
 * engagement-2026-11-30.md.
 */

export type QuestionKind = "rating" | "yesno" | "single" | "multi" | "text";

export const QUESTION_KINDS: readonly QuestionKind[] =
  ["rating", "yesno", "single", "multi", "text"];

export interface Question {
  id: string;
  kind: QuestionKind;
  text: string;
  /** Choices for single and multiple choice; empty otherwise. */
  options: string[];
}

/** Who is asked: everyone, one department or one manager's team. */
export type Audience =
  | { kind: "company" }
  | { kind: "department"; departmentId: string }
  | { kind: "team"; managerId: string };

export interface SurveyDef {
  id: string;
  title: string;
  intro: string;
  audience: Audience;
  /** Anonymous: an answer is kept with its team only, never a name. */
  anonymous: boolean;
  /** Results for a team with fewer answers are not shown. Never < 5. */
  minGroup: number;
  /** ISO dates on the demo's clock. */
  opensOn: string;
  closesOn: string;
  /** HR closed it before its close date. */
  closedNow: boolean;
  status: "draft" | "published";
  questions: Question[];
  createdBy: string;
}

export type SurveyPhase = "draft" | "scheduled" | "open" | "closed";

/** One answer: a number (rating), "yes"/"no", an option, options, text. */
export type AnswerValue = number | string | string[];
export type Answers = Record<string, AnswerValue>;

/** One person's answers. `by` is left out of an anonymous response. */
export interface Response {
  group: string;
  answers: Answers;
  by?: string;
}

export type KudoCategory = "teamwork" | "customer-care" | "ownership" |
  "safety" | "learning";

export const KUDO_CATEGORIES: readonly KudoCategory[] = ["teamwork",
  "customer-care", "ownership", "safety", "learning"];

export interface Kudo {
  id: string;
  from: string;
  to: string;
  category: KudoCategory;
  message: string;
  /** ISO, the demo's today when it was given. */
  on: string;
}

export interface Hidden {
  reason: string;
  by: string;
  on: string;
}
