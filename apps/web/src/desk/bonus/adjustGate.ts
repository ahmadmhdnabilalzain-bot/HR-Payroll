import type { DeskDraft, DeskSlice } from "../log";
import type { Role } from "../../demo/state";
import { IDEA } from "./id";

/**
 * The write gate for a bonus pool's envelope adjustment. Only office
 * seats (HR and the GM) may log one, and only while the pool it is about
 * is still a draft (no send has been logged for it). This file imports
 * types only from ../log, so log.ts can call it with no import cycle.
 * `id.ts` has no imports, so the idea id is read from it directly.
 */
const ADJUST = "bonus-pool-adjust";
const SEND = "bonus-pool-send";

/** May this entry be logged by a seat with this role, on this log? */
export function adjustAllowed(s: DeskSlice, role: Role, entry: DeskDraft)
  : boolean {
  if (entry.idea !== IDEA || entry.kind !== ADJUST) return true;
  if (role !== "hr" && role !== "gm") return false;
  return !s.desk.log.some((e) => e.idea === IDEA && e.kind === SEND &&
    e.ref === entry.ref);
}
