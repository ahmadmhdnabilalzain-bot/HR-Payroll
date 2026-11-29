import { lazy } from "react";
import { definePage } from "../define";
import { agencyItem } from "./item";
import { IDEA, mayOpen } from "./model";

/** Recruitment-agency tracker with guarantee periods (LEDGER 24k). */
export default definePage({
  id: IDEA,
  path: "agency",
  title: "Agency placements",
  mayOpen,
  verbs: { "agency-hold": "held an agency fee as a proposal",
    "agency-claim": "booked a follow-up with an agency",
    "agency-settle": "recorded how an agency settled a guarantee" },
  subject: () => ({ kind: "agency", label: "Agency placement" }),
  item: agencyItem,
  View: lazy(() => import("./Agency").then((m) => ({ default:
    m.Agency }))),
});
