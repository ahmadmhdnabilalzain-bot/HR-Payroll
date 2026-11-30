import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { residenceItem } from "./item";
import { mayOpen } from "./model";

/** Days outside the UAE from declared trips only (24g item 5). */
export default definePage({
  id: IDEA,
  path: "residence",
  title: "Days outside the UAE",
  mayOpen: (v) => mayOpen(v),
  verbs: { "res-set": "changed the residence-days setting",
    "trip-declare": "declared a trip",
    "trip-return": "recorded the return from a trip" },
  subject: () => ({ kind: "residence", label: "Declared trips" }),
  item: (c, ref, v) => residenceItem(c, ref, v),
  View: lazy(() => import("./Residence").then((m) => ({ default:
    m.Residence }))),
});
