import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { mayOpen } from "./model";

/** Corporate tax expense flags: questions, never findings (24j). */
export default definePage({
  id: IDEA,
  path: "ct-flags",
  title: "Corporate tax flags",
  mayOpen: (v) => mayOpen(v),
  verbs: { "ctflag-ok": "marked a corporate tax flag as reviewed",
    "ctflag-ask": "booked a task about a corporate tax flag" },
  subject: () => ({ kind: "desk", label: "Corporate tax flag" }),
  View: lazy(() => import("./CtFlags").then((m) => ({
    default: m.CtFlags }))),
});
