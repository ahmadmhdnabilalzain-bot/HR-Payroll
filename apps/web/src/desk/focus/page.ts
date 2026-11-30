import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { focusItem } from "./item";
import { mayOpen } from "./model";

/** Focus protection and meeting cost: suggestions, never declines. */
export default definePage({
  id: IDEA,
  path: "focus",
  title: "Calendar focus",
  mayOpen: (v) => mayOpen(v),
  verbs: { "focus-add": "set a focus block",
    "focus-drop": "removed a focus block",
    "focus-ask": "asked an organiser to consider moving a meeting",
    "focus-keep": "left a meeting as it is",
    "rate-set": "set a grade-band hourly rate" },
  subject: () => ({ kind: "desk", label: "Calendar focus" }),
  item: (c, ref, v) => focusItem(c, ref, v),
  View: lazy(() => import("./Focus").then((m) => ({ default: m.Focus }))),
});
