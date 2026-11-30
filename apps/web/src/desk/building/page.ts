import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { zoneItem } from "./item";
import { mayOpen } from "./model";

/** Zone use and energy as counts and kWh; proposals, never findings. */
export default definePage({
  id: IDEA,
  path: "building",
  title: "Building and energy",
  mayOpen: (v) => mayOpen(v),
  verbs: { "bld-book": "booked a review of a quiet building zone",
    "bld-skip": "left a quiet building zone as it is",
    "bld-setting": "changed the building used-under setting" },
  subject: () => ({ kind: "desk", label: "Building and energy" }),
  item: (c, ref, v) => zoneItem(c, ref, v),
  View: lazy(() => import("./Building").then((m) =>
    ({ default: m.Building }))),
});
