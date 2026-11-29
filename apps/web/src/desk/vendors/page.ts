import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { vendorItem } from "./item";
import { mayOpen } from "./model";

/** Outsourced-vendor SLA verifier with a deduction proposal (24k). */
export default definePage({
  id: IDEA,
  path: "vendors",
  title: "Outsourced vendors",
  mayOpen: (v) => mayOpen(v),
  verbs: { "vendor-checkin": "recorded a vendor's check-in count",
    "vendor-propose": "proposed a vendor deduction to finance",
    "vendor-answer": "recorded finance's answer on a vendor deduction" },
  subject: () => ({ kind: "vendors", label: "Vendor check" }),
  item: (c, ref, v) => vendorItem(c, ref, v),
  View: lazy(() => import("./Vendors").then((m) => ({ default:
    m.Vendors }))),
});
