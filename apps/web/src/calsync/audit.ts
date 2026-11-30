import { audit, type AuditDef } from "../kernel/define";
import type { CalsyncAction } from "./state";

/**
 * One audit line per action. Lines name the setting, the scope and the
 * counts; never a leave type, a reason, a title or any pay figure.
 */
const TYPES: Record<CalsyncAction["type"], true> = { "cal-settings": true,
  "cal-connect": true, "cal-disconnect": true, "cal-sync": true,
  "cal-demo-change": true };

export const calsyncAudit = (): AuditDef => audit<CalsyncAction>(TYPES,
  (a, c) => {
    const subject = { kind: "setting", id: "calendar-sync",
      label: "Calendar sync" };
    const scope = (key: string): string => key === "company"
      ? "the whole company" : c.d.employee(key).name.en;
    switch (a.type) {
      case "cal-settings": return c.make("setup.calsync-settings", "setup",
        subject, `${c.who} saved version ${c.s.calsync.versions.length + 1}` +
        ` of the calendar sync settings (${a.enabled ? "on" : "off"}, ` +
        `direction ${a.direction}).`);
      case "cal-connect": return c.make("setup.calsync-connect", "setup",
        subject, `${c.who} connected the Demo calendar for ` +
        `${scope(a.key)}.`);
      case "cal-disconnect": return c.make("setup.calsync-disconnect",
        "setup", subject, `${c.who} disconnected the Demo calendar for ` +
        `${scope(a.key)}.`);
      case "cal-sync": return c.make("setup.calsync-run", "setup", subject,
        `${c.who} ran a sync: ${a.counts.created} written, ` +
        `${a.counts.updated} changed, ${a.counts.deleted} removed, ` +
        `${a.counts.imported} busy blocks in, ${a.counts.flagged} ` +
        "flagged.");
      case "cal-demo-change": return c.make("setup.calsync-demo", "setup",
        subject, `${c.who} ${a.change === "delete" ? "removed" : "moved"}` +
        " an entry in the Demo calendar to try the rules.");
    }
  });
