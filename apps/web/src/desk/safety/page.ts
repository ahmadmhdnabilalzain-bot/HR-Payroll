import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { safetyItem } from "./item";
import { mayOpen } from "./model";

/**
 * Short safety trainings with a tap to confirm (LEDGER 24i). The
 * functions are called through wrappers, so a cycle among the imports
 * can never leave the page holding an unset binding.
 */
export default definePage({
  id: IDEA,
  path: "safety",
  title: "Short trainings",
  mayOpen: (v) => mayOpen(v),
  verbs: { "safety-confirm": "confirmed a short training" },
  subject: () => ({ kind: "safety", label: "Short training" }),
  item: (c, ref, v) => safetyItem(c, ref, v),
  View: lazy(() => import("./Safety").then((m) => ({ default:
    m.Safety }))),
});
