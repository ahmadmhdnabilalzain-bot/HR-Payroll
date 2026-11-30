import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { PhotoAction } from "./state";

/** One audit line for each picture stripped on the page. */
export function photoAudit(a: PhotoAction, c: AuditCtx)
  : AuditAddition | null {
  const l = a.line;
  return c.make("setup.photo-stripped", "setup",
    { kind: "photo", id: String(c.s.photoLog.length + 1),
      label: "Photo privacy" },
    `${c.who} stripped a picture on the Photo privacy page: location ` +
    `${l.gpsFound ? "found and removed" : "not found"}, ` +
    `${l.bytesBefore} bytes before, ${l.bytesAfter} after. Nothing was ` +
    "stored or sent.");
}
