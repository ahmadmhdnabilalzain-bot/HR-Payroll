import { canSignOff } from "./access";
import type { DocreadSlice } from "./docread-state";
import type { GrantId } from "../nav/seats";

/** My readings still open, plus drafts I may sign off that someone else
 * made. Its own number: never part of "Waiting for a decision". */
export const toReview = (s: DocreadSlice & { role: "hr" | "gm" |
  "manager" | "employee" | "it"; seatGrants: readonly GrantId[];
  readOnly: boolean }, me: string): number => {
  const seat = { role: s.role, grants: s.seatGrants, readOnly: s.readOnly };
  return s.readings.filter((r) => r.status === "review" && r.by === me)
    .length + s.drafts.filter((d) => d.state === "draft" && d.by !== me &&
    canSignOff(seat, d.target)).length;
};
