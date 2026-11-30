import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { leakItem } from "./item";
import { mayOpen } from "./model";

/** The leaver checklist: company systems only, steps a person marks. */
export default definePage({
  id: IDEA,
  path: "ip-leak",
  title: "Leaver checklist",
  mayOpen: (v) => mayOpen(v),
  verbs: { "ip-step": "marked a leaver checklist step done",
    "ip-handover": "booked a file handover task for a leaver" },
  subject: () => ({ kind: "ip-leak", label: "Leaver checklist" }),
  item: (c, ref, v) => leakItem(c, ref, v),
  View: lazy(() => import("./Leavers").then((m) => ({
    default: m.Leavers }))),
});
