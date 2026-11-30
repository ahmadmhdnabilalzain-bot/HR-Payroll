import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { dupItem } from "./item";
import { mayOpen } from "./model";

/** Possible overlap between teams: a question, never a finding. */
export default definePage({
  id: IDEA,
  path: "dup-work",
  title: "Duplicate-work radar",
  mayOpen: (v) => mayOpen(v),
  verbs: { "dup-talk": "booked a talk about possible overlapping work",
    "dup-not": "marked a pair of work items as not a duplicate",
    "dup-setting": "changed the overlap setting" },
  subject: () => ({ kind: "desk", label: "Duplicate-work radar" }),
  item: (c, ref, v) => dupItem(c, ref, v),
  View: lazy(() => import("./Dupwork").then((m) =>
    ({ default: m.Dupwork }))),
});
