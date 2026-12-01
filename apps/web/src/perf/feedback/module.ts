// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../../nav/types";
import { audit, defineModule, slice } from "../../kernel/define";
import { feedbackAudit } from "./audit";
import { openConcerns } from "./selectors";
import {
  FEEDBACK_INITIAL,
  type FeedbackAction,
  type FeedbackSlice,
  reduceFeedback,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends FeedbackSlice {}
  interface ActionMap { feedback: FeedbackAction }
  interface SectionMap { "perf-feedback": true }
}

const TYPES = {
  "fb-give": true, "fb-request": true, "fb-reply": true,
  "fb-concern": true, "fb-concern-close": true,
} as const;

const ALL_SEATS = ["hr", "gm", "manager", "employee"] as const;

/** The four screens' areas. Their ids start with `feedback.`, so the
 * switch in perf/switches hides them while the feature is off. */
const AREAS: readonly Area[] = [
  { id: "feedback.feed", section: "people", group: "engage",
    label: { en: "Continuous feedback", ar: "التغذية الراجعة " +
      "المستمرة" },
    status: "live", archetype: "custom", roles: ALL_SEATS,
    route: { section: "perf-feedback" },
    keywords: "feedback praise suggestion colleagues continuous recognition " +
      "concern" },
  { id: "feedback.give", section: "people", group: "engage",
    label: { en: "Give feedback", ar: "تقديم تغذية راجعة" },
    status: "live", archetype: "custom", roles: ALL_SEATS,
    route: { section: "perf-feedback", rest: ["give"] },
    keywords: "give feedback praise suggestion colleague value goal" },
  { id: "feedback.ask", section: "people", group: "engage",
    label: { en: "Ask for feedback", ar: "طلب تغذية راجعة" },
    status: "live", archetype: "custom", roles: ALL_SEATS,
    route: { section: "perf-feedback", rest: ["ask"] },
    keywords: "ask request feedback colleagues question reply" },
  { id: "feedback.concerns", section: "people", group: "engage",
    label: { en: "Feedback concerns", ar: "شكاوى التغذية " +
      "الراجعة" },
    status: "live", archetype: "custom", roles: ["hr"],
    route: { section: "perf-feedback", rest: ["concerns"] },
    count: (c) => openConcerns(c.state).length,
    keywords: "concern report misuse feedback HR close" },
];

/**
 * Continuous feedback (build list row "Continuous feedback"). Off until
 * HR or the General manager switches it on, like the other three extras.
 */
export default defineModule({
  id: "perf-feedback",
  title: "Continuous feedback",
  sections: ["perf-feedback"],
  slices: () => [
    slice<FeedbackAction>({ id: "feedback", initial: FEEDBACK_INITIAL,
      types: TYPES, reduce: reduceFeedback }),
  ],
  areas: () => [{ group: "perf-feedback", areas: AREAS }],
  audit: () => [audit<FeedbackAction>(TYPES, (a, c) =>
    feedbackAudit(a, c))],
});
