import { lazy } from "react";
import { definePage } from "../define";
import { IDEA, mayOpen } from "./model";

/** Policy decision trees from the company's own rules (LEDGER 24n). */
export default definePage({
  id: IDEA,
  path: "trees",
  title: "Which one do I need?",
  mayOpen,
  verbs: {},
  View: lazy(() => import("./Trees").then((m) => ({ default: m.Trees }))),
});
