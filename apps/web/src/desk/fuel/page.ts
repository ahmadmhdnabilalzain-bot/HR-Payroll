import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { fuelItem } from "./item";
import { mayOpen } from "./model";

/** Fuel anomalies: questions for the driver, never findings (24k). */
export default definePage({
  id: IDEA,
  path: "fuel",
  title: "Fuel card fills",
  mayOpen: (v) => mayOpen(v),
  verbs: { "fuel-ok": "marked a fuel fill as fine",
    "fuel-ask": "asked about a fuel fill" },
  subject: () => ({ kind: "fuel", label: "Fuel fill" }),
  item: (c, ref, v) => fuelItem(c, ref, v),
  View: lazy(() => import("./Fuel").then((m) => ({ default: m.Fuel }))),
});
