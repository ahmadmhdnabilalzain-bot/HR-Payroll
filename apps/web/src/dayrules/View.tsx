import type { ViewProps } from "../kernel/ui";
import { DaysFromHours } from "./Days";
import { DayrulesSettings } from "./Settings";

/** `#/dayrules` is the policy page; `#/dayrules/days` is Days from
 * hours. */
export function DayrulesView(p: ViewProps) {
  return p.rest[0] === "days" ? <DaysFromHours />
    : <DayrulesSettings />;
}
