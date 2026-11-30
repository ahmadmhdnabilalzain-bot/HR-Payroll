import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { infoOf } from "./model";
import type { ConnAction } from "./state";

/**
 * The audit line for a step of a connector. Who did what, and for a run
 * the file, the record count and the hash. Never an amount: the trail
 * is read by roles that may not see pay, and the totals live in the run
 * log, which they cannot open.
 */
export function connAudit(a: ConnAction, c: AuditCtx): AuditAddition | null {
  const { make, who } = c;
  const e = a.event;
  const label = infoOf(e.connector)?.name ?? e.connector;
  const subject = (id: string): AuditAddition["subject"] =>
    ({ kind: "ledger", id, label: `Connector ${label}` });
  if (e.kind === "map") {
    return make(e.client === null ? "setup.connector-map-reset"
      : "setup.connector-map-set", "setup", subject(e.connector),
    e.client === null
      ? `${who} reset the ${label} mapping of account ${e.ours} to the ` +
        "client mapping or the starter."
      : `${who} mapped account ${e.ours} for ${label} to ` +
        `${e.client.code}.`);
  }
  const what = e.what === "journal" ? "journal file"
    : `${e.what} file check`;
  return make("setup.connector-run", "setup", subject(e.hash.slice(0, 12)),
    `${who} ran the ${label} ${what} (demo run): ${e.file}, ` +
    `${e.records} records, hash ${e.hash.slice(0, 16)}, ` +
    (e.ok ? "no problems." : `${e.problems.length} problems listed in ` +
      "the error log.") + " Nothing was sent to any system and the " +
    "books were not changed.");
}
