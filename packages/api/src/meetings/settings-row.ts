import {
  MEETING_DEFAULTS,
  MeetingSettingsBody,
} from "@payroll/contract";
import type { Db } from "../db/db";

/** The stored body and version; defaults (version 0) when none. */
export async function settingsRow(tx: Db, companyId: string, lock = false)
  : Promise<{ version: number; body: MeetingSettingsBody }> {
  const [r] = await tx.query<{ version: number; body: unknown }>(
    `SELECT version, body FROM meeting_settings WHERE company_id = $1
     ${lock ? "FOR UPDATE" : ""}`, [companyId]);
  if (r === undefined) return { version: 0, body: MEETING_DEFAULTS };
  return { version: r.version, body: MeetingSettingsBody.parse(r.body) };
}
