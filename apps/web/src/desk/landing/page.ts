import { lazy } from "react";
import { definePage } from "../define";
import { landingItem } from "./item";
import { IDEA, mayOpen } from "./model";

/** First weeks of a new starter (LEDGER 24k relocation timeline, 24n
 * onboarding progress track). */
export default definePage({
  id: IDEA,
  path: "landing",
  title: "First weeks",
  mayOpen,
  verbs: { "step-done": "marked a first-weeks step done",
    "step-book": "booked a first-weeks step as a task" },
  subject: () => ({ kind: "first-weeks", label: "First weeks" }),
  item: landingItem,
  View: lazy(() => import("./Landing").then((m) => ({ default:
    m.Landing }))),
});
