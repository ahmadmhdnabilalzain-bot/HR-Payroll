import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { canSee, personFor } from "../demo/time-off";

/**
 * Where a leave request opens: the viewer's own go to My requests,
 * another person's to that person's leave requests when the role may
 * see them, else to the Time off list (there is no page per request).
 */
export function leaveHref(d: DemoData, s: Pick<DemoState, "role">,
  employeeId: string): string {
  if (employeeId === personFor(d, s.role)) return hrefOf("me", "requests");
  return canSee(d, s, employeeId)
    ? hrefOf("people", employeeId, "requests") : hrefOf("time-off");
}
