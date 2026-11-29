import { lazy } from "react";
import { definePage } from "../define";
import { IDEA, mayOpen } from "./model";

/** The company on any date: the as-of scrubber (LEDGER 24n). */
export default definePage({
  id: IDEA,
  path: "asof",
  title: "The company on a date",
  mayOpen,
  verbs: {},
  View: lazy(() => import("./AsOf").then((m) => ({ default: m.AsOf }))),
});
