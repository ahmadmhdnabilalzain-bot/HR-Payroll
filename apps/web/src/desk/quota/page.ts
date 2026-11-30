import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { quotaItem } from "./item";
import { mayOpen } from "./model";

/** The quota balancer: a proposal to the sales head, never a change. */
export default definePage({
  id: IDEA,
  path: "quota",
  title: "Sales quota balancer",
  mayOpen: (v) => mayOpen(v),
  verbs: { "quota-target": "entered a sales target",
    "quota-present": "entered a present quota split",
    "quota-reviewed": "marked a quota proposal reviewed",
    "quota-task": "booked a task about a quota proposal" },
  subject: () => ({ kind: "desk", label: "Quota proposal" }),
  item: (c, ref, v) => quotaItem(c, ref, v),
  View: lazy(() => import("./Quota").then((m) => ({ default: m.Quota }))),
});
