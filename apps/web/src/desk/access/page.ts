import { lazy } from "react";
import { definePage } from "../define";
import { accessItem } from "./item";
import { IDEA } from "./id";
import { mayOpen } from "./model";

/** Exit IP protection: an access review of company systems (24h). */
export default definePage({
  id: IDEA,
  path: "access",
  title: "Access review",
  mayOpen: (v) => mayOpen(v),
  verbs: { "access-close": "marked a company system closed for a leaver",
    "access-review": "booked an access review for IT" },
  subject: () => ({ kind: "access", label: "Access review" }),
  item: (c, ref, v) => accessItem(c, ref, v),
  View: lazy(() => import("./Access").then((m) => ({ default:
    m.Access }))),
});
