import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { planItem } from "./item";
import { mayOpen } from "./model";

/** Equity and pool view from figures the finance team typed (24j). */
export default definePage({
  id: IDEA,
  path: "equity",
  title: "Share plans",
  mayOpen: (v) => mayOpen(v),
  verbs: { "share-review": "marked a share plan statement as reviewed",
    "share-ask": "asked finance to confirm a share plan's unit price" },
  subject: () => ({ kind: "equity", label: "Share plan" }),
  item: (c, ref, v) => planItem(c, ref, v),
  View: lazy(() => import("./Equity").then((m) => ({ default:
    m.Equity }))),
});
