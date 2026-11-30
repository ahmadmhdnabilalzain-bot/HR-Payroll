import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { gapItem } from "./item";
import { mayOpen } from "./model";

/** Policy against practice: differences to review, never findings. */
export default definePage({
  id: IDEA,
  path: "policy-gap",
  title: "Policy against practice",
  mayOpen: (v) => mayOpen(v),
  verbs: { "gap-reviewed": "marked a policy difference as reviewed",
    "gap-task": "booked a task about a policy difference" },
  subject: () => ({ kind: "policy-gap", label: "Policy difference" }),
  item: (c, ref, v) => gapItem(c, ref, v),
  View: lazy(() => import("./Gaps").then((m) => ({ default: m.Gaps }))),
});
