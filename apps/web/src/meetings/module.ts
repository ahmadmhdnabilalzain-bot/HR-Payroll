// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { meetingAudit } from "./audit";
import { MEETINGS_INITIAL, type MeetingsSlice } from "./model";
import {
  MEETING_ACTIONS,
  reduceMeetings,
  type MeetingAction,
} from "./state";
import { meetingNotes, meetingTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends MeetingsSlice {}
  interface ActionMap { meetings: MeetingAction }
  interface SectionMap { meetings: true }
}

const TYPES = Object.fromEntries(MEETING_ACTIONS.map((t) => [t, true])) as
  Record<MeetingAction["type"], true>;

/**
 * Meetings and the Meeting assistant (LEDGER 24dd, 24dc), in
 * Operations: schedule a meeting with colleagues, see their
 * availability, invite, answer, and turn pasted notes into minutes and
 * proposed tasks by written rules. The call itself is in the client's
 * own tool; the meeting holds its link.
 */
const AREAS: readonly Area[] = [
  { id: "ops.meetings", section: "time", group: "today",
    label: { en: "Meetings", ar: "الاجتماعات" }, status: "live",
    archetype: "custom", roles: ["hr", "gm", "manager", "employee", "it"],
    route: { section: "meetings" },
    keywords: "meetings schedule a meeting invite agenda minutes notes " +
      "assistant tasks calendar one-to-one availability link teams zoom " +
      "meet accept decline propose another time" },
];

export default defineModule({
  id: "meetings",
  sections: ["meetings"],
  slices: () => [
    slice<MeetingAction>({ id: "meetings", initial: MEETINGS_INITIAL,
      types: TYPES, reduce: reduceMeetings }),
  ],
  areas: () => [{ group: "meetings", areas: AREAS }],
  audit: () => [audit<MeetingAction>(TYPES, (a, c) => meetingAudit(a, c))],
  notes: () => [
    { id: "meetings", place: "main", provide: (d, s) => meetingNotes(d, s) },
  ],
  tasks: () => [
    { id: "meetings", provide: (d, s) => meetingTasks(d, s) },
  ],
});
