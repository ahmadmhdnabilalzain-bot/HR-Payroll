import { lazy } from "react";
import { definePage } from "../define";
import { IDEA } from "./id";
import { bonusItem } from "./item";
import { mayOpen } from "./model";

/** Draft branches for bonus pools, with sign-off before they count. */
export default definePage({
  id: IDEA,
  path: "bonus",
  title: "Bonus pool drafts",
  mayOpen: (v) => mayOpen(v),
  verbs: { "bonus-draft": "saved a bonus pool draft",
    "bonus-send": "sent a bonus pool draft for sign-off",
    "bonus-signoff": "signed off a bonus pool draft",
    "bonus-decline": "declined a bonus pool draft. A reason was given.",
    "bonus-discard": "discarded a bonus pool draft" },
  subject: () => ({ kind: "bonus", label: "Bonus pool draft" }),
  item: (c, ref, v) => bonusItem(c, ref, v),
  View: lazy(() => import("./Bonus").then((m) => ({ default:
    m.Bonus }))),
});
