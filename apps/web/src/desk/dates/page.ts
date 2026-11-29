import { lazy } from "react";
import { definePage } from "../define";
import { IDEA, mayOpen } from "./model";

/** Leave dates with team cover, before the request (LEDGER 24n). */
export default definePage({
  id: IDEA,
  path: "dates",
  title: "Check dates before you ask",
  mayOpen,
  verbs: {},
  View: lazy(() => import("./Dates").then((m) => ({ default: m.Dates }))),
});
