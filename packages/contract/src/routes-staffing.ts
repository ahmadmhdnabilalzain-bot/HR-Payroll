import { z } from "zod";
import { Id, IsoDate, listOf } from "./primitives";
import { ten, type RouteDef } from "./route-def";
import { CalendarQuery } from "./time-calendar";

/** LEA-015: days below a department's minimum on duty. */
const PersonRef = z.object({ id: Id, name: z.string() });

export const StaffingFlagView = z.object({
  code: z.literal("BELOW_MINIMUM"),
  date: IsoDate,
  departmentId: Id,
  scope: z.enum(["department", "role", "shift"]),
  minimum: z.number().int(),
  available: z.number().int().min(0),
  shortBy: z.number().int().min(1),
  headcount: z.number().int().min(0),
  onLeave: z.array(PersonRef),
  rostered: z.array(PersonRef),
});
export type StaffingFlagView = z.infer<typeof StaffingFlagView>;
export const StaffingFlagList = listOf(StaffingFlagView);

/**
 * Computed on the server by the engine's `staffingCheck`: the owner and
 * hr see every department; a manager only their own. Informational.
 */
export const STAFFING_ROUTES: readonly RouteDef[] = [
  ten(["owner", "hr", "manager"], { id: "listStaffingFlags",
    method: "GET", path: "/v1/time/staffing", query: CalendarQuery,
    response: StaffingFlagList }),
];
