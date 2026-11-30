// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute } from "../../nav/types";

/**
 * Interviews and assessments (feature `assess`). Every id starts with
 * `assess.` so the switch hides them while the feature is off. HR edits,
 * the General manager reads, a hiring manager reads and files their own
 * scorecard; question sets are HR and the General manager only. IT and
 * the employee have none of it (it shows candidates' records).
 */
const STAFF = ["hr", "gm", "manager"] as const;
const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "talent-assess", rest });

export const AREAS: readonly Area[] = [
  { id: "assess.interviews", section: "people", group: "hiring",
    label: { en: "Interview slots", ar: "مواعيد المقابلات" },
    status: "live", archetype: "LF", roles: STAFF, noIt: true,
    route: at("interviews"),
    keywords: "interview slots meeting link scorecard panel video call " +
      "teams zoom meet candidate" },
  { id: "assess.sets", section: "people", group: "hiring",
    label: { en: "Question sets", ar: "مجموعات الأسئلة" },
    status: "live", archetype: "LF", roles: OFFICE, noIt: true,
    route: at("sets"),
    keywords: "skill assessment question set multiple choice quiz test " +
      "pass mark candidate answers" },
  { id: "assess.results", section: "people", group: "hiring",
    label: { en: "Assessment results", ar: "نتائج التقييمات" },
    status: "live", archetype: "RP", roles: STAFF, noIt: true,
    route: at("results"),
    blurb: "How did each candidate score on interviews and skill " +
      "assessments?",
    keywords: "assessment results scorecard average spread score pass " +
      "candidate interview" },
];
