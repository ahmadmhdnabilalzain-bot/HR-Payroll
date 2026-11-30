import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { mayOpen } from "./model";

/** The cash-flow forecast: alerts and forecasts only (24i). */
export default definePage({
  id: IDEA,
  path: "cashflow",
  title: "Payroll cash-flow forecast",
  mayOpen: (v) => mayOpen(v),
  verbs: { "margin-set": "set the cash alert margin",
    "cash-book": "booked a cash cover task for Finance" },
  subject: () => ({ kind: "cashflow", label: "Cash-flow forecast" }),
  View: lazy(() => import("./Cashflow").then((m) =>
    ({ default: m.Cashflow }))),
});
