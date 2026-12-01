import { audit, type AuditDef } from "../kernel/define";
import type { ReaderAction } from "./state";

/**
 * One audit line per reader sync action: the switch, each run and each
 * retry. A line holds the run, the reader's code and counts; never a
 * person code or a raw punch line.
 */
type Handled = ReaderAction["type"];
const TYPES: Record<Handled, true> = { "rs-switch": true, "rs-run": true };

export const readerAudit = (): AuditDef => audit<ReaderAction>(TYPES,
  (a, c) => {
    switch (a.type) {
      case "rs-switch": return c.make(a.on ? "time.reader-sync-on"
        : "time.reader-sync-off", "time", { kind: "setting",
        id: "reader-sync", label: "Biometric reader sync" },
      `${c.who} switched biometric reader sync ${a.on ? "on" : "off"}.`);
      case "rs-run": {
        const r = a.run;
        const id = `rs-${c.s.readerRuns.length + 1}`;
        const subject = { kind: "reader-sync-run", id,
          label: `${r.connector} ${r.deviceCode}` };
        if (r.status === "failed") {
          return c.make("time.reader-sync-failed", "time", subject,
            `${c.who} ran the ${r.connector}; it failed (${r.failure}) ` +
            `on try ${r.attempt}.`);
        }
        const what = `${r.matched} booked, ${r.unmatched} to match, ` +
          `${r.duplicates} already kept, ${r.errors.length} errors.`;
        return c.make(r.retryOf === null ? "time.reader-sync-ran"
          : "time.reader-sync-retried", "time", subject,
        r.retryOf === null ? `${c.who} ran the ${r.connector}: ${what}`
          : `${c.who} tried ${r.retryOf} again: ${what}`);
      }
    }
  });
