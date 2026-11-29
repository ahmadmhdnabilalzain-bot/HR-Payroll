import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { mayOpen } from "./model";

/**
 * Paste-to-draft for leave requests (LEDGER 24n). It records nothing in
 * the desk log: the request itself is the leave request form's own, so
 * the audit trail and the undo are that form's.
 */
export default definePage({
  id: IDEA,
  path: "paste",
  title: "Write a leave request",
  mayOpen: (v) => mayOpen(v),
  verbs: {},
  View: lazy(() => import("./Paste").then((m) => ({ default:
    m.Paste }))),
});
