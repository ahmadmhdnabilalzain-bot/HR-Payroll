import {
  MEETINGS_BLOCKED_NOTE,
  MEETINGS_GATE_RECORDED_NOTE,
  type LaunchState,
  type MeetingSettingsBody,
} from "@payroll/contract";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { ApiError } from "../http/errors";
import type { MeetingPorts } from "./ports";
import { settingsRow } from "./settings-row";

/**
 * The launch gate as shown (Ruling 1). Open says only that a reference
 * is recorded; it makes no claim about the telecom position.
 */
export function launchState(p: MeetingPorts): LaunchState {
  return p.launch.open
    ? { open: true, note: MEETINGS_GATE_RECORDED_NOTE }
    : { open: false, note: MEETINGS_BLOCKED_NOTE };
}

/**
 * For creating, joining, recording and processing only. Reads,
 * consent withdrawal and purges never pass through here, so erasure
 * still works after meetings are switched off.
 */
export async function assertMeetingsOn(tx: Db, deps: HandlerDeps,
  companyId: string): Promise<MeetingSettingsBody> {
  if (!deps.meetings.launch.open) {
    throw new ApiError("MEETINGS_LAUNCH_BLOCKED");
  }
  const s = (await settingsRow(tx, companyId)).body;
  if (!s.meetingsEnabled) throw new ApiError("MEETINGS_DISABLED");
  return s;
}
