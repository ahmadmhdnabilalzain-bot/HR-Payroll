import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { mayOpen } from "./model";

/** In-app concierge: routes words to screens, records nothing. */
export default definePage({
  id: IDEA,
  path: "concierge",
  title: "Where do I go?",
  mayOpen: (v) => mayOpen(v),
  verbs: {},
  View: lazy(() => import("./Concierge").then((m) => ({ default:
    m.Concierge }))),
});
