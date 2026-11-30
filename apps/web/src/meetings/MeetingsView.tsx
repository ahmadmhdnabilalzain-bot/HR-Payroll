import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { MeetingForm } from "./Form";
import { MeetingsList } from "./List";
import { MeetingPage } from "./MeetingPage";

/**
 * `#/meetings` (the list), `#/meetings/new` (the form),
 * `#/meetings/new/with/<personId>` (the form with that person chosen),
 * `#/meetings/new/with/<personId>/link` (the same, set up as a call
 * with them: a one-to-one) and `#/meetings/<id>` (a meeting).
 */
export function MeetingsView(p: ViewProps) {
  const [a, b, c, d, e] = p.rest;
  if (a === undefined) return <MeetingsList />;
  if (a === "new") {
    if (b === undefined) return <MeetingForm />;
    if (b !== "with" || c === undefined || e !== undefined ||
      (d !== undefined && d !== "link")) return <Outside missing />;
    return <MeetingForm key={`${c}${d ?? ""}`} withId={c}
      call={d === "link"} />;
  }
  return b === undefined ? <MeetingPage id={a} /> : <Outside missing />;
}
