import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { REPORT, type FileDropAction } from "./state";
import { say } from "./words";

/**
 * The audit lines of Reports by SFTP. Each names the destination's name
 * and host and the action, never a key. The trail holds English; the
 * Arabic halves in words.ts are kept for the same lines in Arabic.
 */
export function fileDropAudit(a: FileDropAction, c: AuditCtx)
  : AuditAddition | null {
  if (a.op === "destination") {
    return c.make("setup.filedrop-destination", "setup",
      { kind: "filedrop", id: "destination", label: a.name },
      say("en", "audit.dest", { who: c.who, name: a.name, host: a.host }));
  }
  const report = say("en", REPORT[a.report].title);
  if (a.op === "schedule") {
    if (!a.on) {
      return c.make("setup.filedrop-schedule-off", "setup",
        { kind: "filedrop", id: a.report, label: report },
        say("en", "audit.schedOff", { who: c.who, report }));
    }
    const dest = c.s.filedrop.destinations.find((d) =>
      d.id === a.destinationId);
    if (dest === undefined) return null;
    return c.make("setup.filedrop-schedule-on", "setup",
      { kind: "filedrop", id: a.report, label: report },
      say("en", "audit.schedOn", { who: c.who, report, name: dest.name }));
  }
  const dest = c.s.filedrop.destinations.find((d) =>
    d.id === c.s.filedrop.schedules[a.report].destinationId);
  if (dest === undefined) return null;
  const outcome = say("en", a.failAt === "none" ? "audit.delivered"
    : "audit.failed");
  return c.make("setup.filedrop-send", "setup",
    { kind: "filedrop", id: a.report, label: report },
    say("en", "audit.send", { who: c.who, report, name: dest.name,
      host: dest.host, outcome }));
}
