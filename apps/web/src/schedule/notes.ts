import type { HomeNotification } from "../demo/data/home-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { shortDay } from "../okr/fmt";
import { areaTitle } from "./derive";
import { DELIVERY } from "./model";
import { idsOf } from "./people";
import { say } from "./words";

/**
 * The in-app inbox note each recipient gets when a report is run from
 * the demo ("Run now"). Only runs made in this demo write notes; the
 * seeded history does not. A note opens the run log. It is not a
 * decision, so "Waiting for a decision" never moves, and it carries no
 * figure: only the report's name, the row count and the file type.
 */
export function schedNotes(d: DemoData, s: DemoState)
  : (HomeNotification & { href: string;
    ar?: { title: string; text: string } })[] {
  const me = personFor(d, s.role);
  const href = "#/schedule/log";
  return s.schedRuns.flatMap((r) => {
    if (r.outcome !== "queued" || !idsOf(d, r.recipients).includes(me)) {
      return [];
    }
    const vars = { report: areaTitle(r.areaId, "en"), name: r.name,
      rows: r.rows, kind: r.format.toUpperCase() };
    const arVars = { ...vars, report: areaTitle(r.areaId, "ar") };
    const day = r.at.slice(0, 10);
    return [{ id: `note-sched-${r.id}`, assigneeId: me,
      createdOn: { iso: day, display: shortDay(day) },
      agoText: day === d.people.asOf ? "Today" : shortDay(day),
      level: "info" as const, title: say("en", "note.title", vars),
      body: `${say("en", "note.body", vars)} ${DELIVERY}.`, read: false,
      source: { kind: "schedule", id: r.id }, target: href, href,
      ar: { title: say("ar", "note.title", arVars),
        text: `${say("ar", "note.body", arVars)} ${say("ar", "delivery")}` },
    }];
  });
}
