import { lazy } from "react";
import { definePage } from "../define";
import { IDEA, mayOpen } from "./model";

/** Prompt-to-view for the staff list: it records nothing. */
export default definePage({
  id: IDEA,
  path: "table",
  title: "Build a staff table",
  mayOpen,
  verbs: {},
  View: lazy(() => import("./Table").then((m) => ({ default:
    m.Table }))),
});
