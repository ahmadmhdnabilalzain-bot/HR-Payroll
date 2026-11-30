import type { AuditAddition } from "../demo/audit-state";
import type { Make } from "../kernel/define";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { areaTitle, every } from "./derive";
import { idsOf } from "./people";
import type { SchedAction } from "./state";

const subject = (id: string, label: string): AuditAddition["subject"] =>
  ({ kind: "schedule", id, label });

/**
 * The audit line for a step on a scheduled report: who did what to which
 * schedule. The trail is read by roles that may not see pay, so a line
 * names the schedule and the report, never a figure or a row's content.
 * Nothing is sent anywhere, and the lines say so only by saying "queued
 * to the in-app inbox". The trail is append only: a delete is its own line.
 */
export function schedAudit(a: SchedAction, s: DemoState, d: DemoData,
  make: Make, who: string): AuditAddition | null {
  const name = (id: string): string =>
    every(d, s).find((x) => x.id === id)?.name ?? "a scheduled report";
  switch (a.type) {
    case "sched-add": return make("setup.schedule-added", "setup",
      subject(`sched-${String(s.schedSeq)}`, a.schedule.name),
      `${who} scheduled "${a.schedule.name}" ${a.schedule.freq}, at ` +
      `${a.schedule.time}, as ${a.schedule.format.toUpperCase()}, for ` +
      `${String(idsOf(d, a.schedule.recipients).length)} people.`);
    case "sched-pause": return make("setup.schedule-paused", "setup",
      subject(a.id, name(a.id)), `${who} paused "${name(a.id)}".`);
    case "sched-resume": return make("setup.schedule-resumed", "setup",
      subject(a.id, name(a.id)), `${who} resumed "${name(a.id)}".`);
    case "sched-delete": return make("setup.schedule-deleted", "setup",
      subject(a.id, name(a.id)), `${who} deleted "${name(a.id)}"; its ` +
      "log lines stay.");
    case "sched-run": return make("setup.schedule-run", "setup",
      subject(a.run.scheduleId, a.run.name), a.run.outcome === "queued"
        ? `${who} ran "${a.run.name}" now (demo): ${String(a.run.rows)} ` +
          `rows of ${areaTitle(a.run.areaId, "en")}, queued to the ` +
          "in-app inbox." : `${who} ran "${a.run.name}" now (demo); it ` +
          "failed and nothing was queued.");
  }
}
