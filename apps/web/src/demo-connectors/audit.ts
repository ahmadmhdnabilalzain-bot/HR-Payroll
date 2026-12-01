import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { connectorOf } from "./registry";
import { runOf, type DemoConnAction } from "./state";

/**
 * One audit line for each action: who ran which Demo connector with the
 * counts, or who switched which mapping row on or off. Never an amount
 * (the trail is read by roles that may not see money). A step the
 * reducer would ignore writes nothing: the state passed in is the one
 * from before the action.
 */
export function demoConnAudit(a: DemoConnAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s } = c;
  const conn = connectorOf(a.connector);
  if (conn === undefined) return null;
  const subject = { kind: "connector", id: conn.id, label: conn.label };
  if (a.type === "dcn-run") {
    const r = runOf(s, a);
    if (r === null) return null;
    const l = r.log;
    return make("setup.demo-connector-run", "setup", subject,
      `${who} ran the ${conn.label}: ${l.created} created, ` +
      `${l.updated} updated, ${l.skipped} skipped, ${l.failed} failed. ` +
      "Nothing was sent to any system.");
  }
  const row = conn.mapping.find((m) => m.id === a.row);
  const was = s.demoConnOff[`${conn.id}|${a.row}`] !== true;
  if (row === undefined || was === a.enabled ||
    (s.role !== "hr" && s.role !== "gm") || s.readOnly) return null;
  return make("setup.demo-connector-map", "setup", subject,
    `${who} switched ${a.enabled ? "on" : "off"} the mapping row ` +
    `${row.from} to ${row.to} of the ${conn.label}.`);
}
