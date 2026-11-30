import type { ViewProps } from "../kernel/ui";
import { MyCalendar } from "./MyCalendar";
import { CalsyncSetup } from "./Setup";

/** `#/calsync` is the Setup page; `#/calsync/mine` is My calendar. */
export function CalsyncView(p: ViewProps) {
  return p.rest[0] === "mine" ? <MyCalendar /> : <CalsyncSetup />;
}
