import { lazy } from "react";
import { definePage } from "../define";
import { coverItem } from "./item";
import { IDEA, mayOpen } from "./model";

/** Absence shield: cover while someone is away (LEDGER 24j). */
export default definePage({
  id: IDEA,
  path: "cover",
  title: "Cover while away",
  mayOpen,
  verbs: { "cover-book": "booked cover for a task while someone is away",
    "cover-waive": "marked a task as needing no cover" },
  subject: () => ({ kind: "cover", label: "Cover while away" }),
  item: coverItem,
  View: lazy(() => import("./Cover").then((m) => ({ default: m.Cover }))),
});
