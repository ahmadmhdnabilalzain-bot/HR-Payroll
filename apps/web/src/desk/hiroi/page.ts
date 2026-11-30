import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { hiroiItem } from "./item";
import { mayOpen } from "./model";

/** Hiring return and revenue per head: department figures, an estimate. */
export default definePage({
  id: IDEA,
  path: "hiroi",
  title: "Hiring return and revenue per head",
  mayOpen: (v) => mayOpen(v),
  verbs: { "hiroi-revenue": "entered a department revenue figure" },
  subject: () => ({ kind: "desk", label: "Hiring return" }),
  item: (c, ref, v) => hiroiItem(c, ref, v),
  View: lazy(() => import("./Hiroi").then((m) => ({ default: m.Hiroi }))),
});
