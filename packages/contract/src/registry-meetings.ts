import type { z } from "zod";
import * as settings from "./meeting-settings";
import * as processors from "./meeting-processors";
import * as meetings from "./meetings";
import * as room from "./meeting-room";

/** Plan 14's named schemas (OpenAPI components and EXAMPLES keys). */
const NAMES: [Record<string, unknown>, string[]][] = [
  [settings, ["MeetingSettingsBody", "MeetingSettings",
    "MeetingSettingsUpdate", "MeetingCompliance", "LaunchState",
    "MeetingProviders"]],
  [processors, ["ProcessorEntry"]],
  [meetings, ["MeetingCreate", "MeetingUpdate", "MeetingParticipant",
    "Meeting", "MeetingListItem", "MeetingList"]],
  [room, ["JoinResult", "RecordingBanner", "RoomState", "LockRequest"]],
];

export const MEETING_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.flatMap(([mod, names]) => names.map((n) => {
    const s = mod[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  })));
