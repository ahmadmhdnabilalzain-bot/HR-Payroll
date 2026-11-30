import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { middayItem } from "./item";
import { mayOpen } from "./model";

/** Midday-break evidence: what was scheduled on hot days (24i). */
export default definePage({
  id: IDEA,
  path: "midday",
  title: "Midday-break evidence",
  mayOpen: (v) => mayOpen(v),
  verbs: { "midday-set": "changed the midday-break setting",
    "midday-break": "recorded a midday break as scheduled",
    "midday-moved": "recorded a shift moved out of the midday window",
    "midday-none": "recorded that no outdoor work was scheduled" },
  subject: () => ({ kind: "midday", label: "Midday-break evidence" }),
  item: (c, ref, v) => middayItem(c, ref, v),
  View: lazy(() => import("./Midday").then((m) => ({ default:
    m.Midday }))),
});
