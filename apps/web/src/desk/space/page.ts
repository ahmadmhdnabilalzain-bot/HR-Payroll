import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { spaceItem } from "./item";
import { mayOpen } from "./model";

/** Office space: a proposal from declared days, never applied. */
export default definePage({
  id: IDEA,
  path: "space",
  title: "Office space",
  mayOpen: (v) => mayOpen(v),
  verbs: { "zone-set": "set the desks in a zone",
    "buffer-set": "set the spare share of desks",
    "cost-set": "set the cost of a desk",
    "pattern-set": "set a team's office days",
    "space-book": "booked a desk-sharing proposal as a task" },
  subject: () => ({ kind: "desk", label: "Office space" }),
  item: (c, ref, v) => spaceItem(c, ref, v),
  View: lazy(() => import("./Space").then((m) => ({ default: m.Space }))),
});
