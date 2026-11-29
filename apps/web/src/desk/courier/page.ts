import { lazy } from "react";
import { definePage } from "../define";
import { courierItem } from "./item";
import { IDEA, mayOpen } from "./model";

/** Print-and-courier queue for wet-ink letters (LEDGER 24n). */
export default definePage({
  id: IDEA,
  path: "courier",
  title: "Paper letters",
  mayOpen,
  verbs: { "paper-step": "moved a paper letter to its next step",
    "run-book": "booked a courier run as a task" },
  subject: () => ({ kind: "paper-letter", label: "Paper letter" }),
  item: courierItem,
  View: lazy(() => import("./Courier").then((m) => ({ default:
    m.Courier }))),
});
