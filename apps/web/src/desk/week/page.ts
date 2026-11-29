import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { weekItem } from "./item";
import { mayOpen } from "./model";

/** Work from tasks and time: a person's own week (LEDGER 24g idea 9). */
export default definePage({
  id: IDEA,
  path: "week",
  title: "My week",
  mayOpen: (v) => mayOpen(v),
  verbs: { "week-send": "sent their week to the person who decides " +
    "their requests" },
  subject: () => ({ kind: "week", label: "A week sent" }),
  item: (c, ref, v) => weekItem(c, ref, v),
  View: lazy(() => import("./Week").then((m) => ({ default: m.Week }))),
});
