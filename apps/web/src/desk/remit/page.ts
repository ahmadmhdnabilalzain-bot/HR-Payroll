import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { mayOpen } from "./model";

/** The remittance split: a person's own, private instruction (24h). */
export default definePage({
  id: IDEA,
  path: "remit",
  title: "Remittance split",
  mayOpen: (v) => mayOpen(v),
  verbs: { "split-add": "recorded a remittance split instruction",
    "split-end": "ended a remittance split instruction" },
  subject: () => ({ kind: "remit", label: "Remittance split" }),
  View: lazy(() => import("./Remit").then((m) => ({ default: m.Remit }))),
});
