import {
  drain,
  mayDo,
  phaseOf,
  undoOpen,
  type CaptureMode,
  type ClockKind,
  type Gap,
} from "@payroll/time-client/clock";

/**
 * Employee attendance logging (apps/web/src/clock). One slice in the demo
 * store:
 * clock events with where they were made, the person's answer to the
 * notice, the pause switch, the offline flag, the demo clock and the
 * company's capture setting. No coordinates and no picture are kept
 * here: only the site's name, the distance and the accuracy. The
 * picture lives behind the vault port (clock/vault.ts) and is named
 * here by a reference. Nothing here reads a clock: every action
 * carries its own time.
 */
export interface ClockEvent {
  id: string;
  employeeId: string;
  date: string;
  kind: ClockKind;
  /** Minutes from midnight on the demo clock when it was made. */
  minute: number;
  /** Monotonic ms (performance.now) when made: for the undo only. */
  madeMs: number;
  via: "phone" | "laptop";
  /** Saved on the device, not sent yet. */
  queued: boolean;
  /** Time is the device's until sent (the real product uses the
   * server's time). */
  deviceTime: boolean;
  placeId: string | null;
  placeName: string | null;
  /** A reading was taken and no site was within range. */
  away: boolean;
  awayReason: string | null;
  distanceM: number | null;
  accuracyM: number | null;
  photoRef: string | null;
  /** A wanted photo or place is missing, and why. */
  gaps: Gap[];
  gapReason: string | null;
  undone: boolean;
}

export type ClockDraft = Omit<ClockEvent, "id" | "queued" | "deviceTime" |
  "undone">;

export type PhotoAccess = "hr" | "hr-gm" | "hr-manager";

export interface ClockSetting {
  mode: CaptureMode;
  /** Days a photo is kept; required before the mode can be on. */
  retentionDays: number | null;
  access: PhotoAccess;
}

export interface ClockConsent { agreed: boolean; on: string;
  noticeVersion: number }

export interface PhotoView { id: string; eventId: string; by: string;
  on: string }

export interface ClockSlice {
  clockEvents: ClockEvent[];
  clockConsent: Record<string, ClockConsent>;
  clockPaused: Record<string, boolean>;
  clockOnline: boolean;
  /** The demo clock, "HH:MM". */
  clockNow: string;
  clockSetting: ClockSetting;
  clockViews: PhotoView[];
  clockSeq: number;
}

export type ClockAction =
  | { type: "clock-consent"; employeeId: string; agreed: boolean;
    on: string; noticeVersion: number }
  | { type: "clock-consent-withdraw"; employeeId: string; on: string }
  | { type: "clock-event"; draft: ClockDraft }
  | { type: "clock-undo"; id: string; nowMs: number }
  | { type: "clock-pause"; employeeId: string }
  | { type: "clock-resume"; employeeId: string }
  | { type: "clock-online"; online: boolean }
  | { type: "clock-now"; time: string }
  | { type: "clock-setting"; setting: ClockSetting }
  | { type: "clock-photo-view"; eventId: string; by: string; on: string };

/** The demo company's setting: on, for the demo tenant only. */
export const CLOCK_INITIAL: ClockSlice = {
  clockEvents: [], clockConsent: {}, clockPaused: {}, clockOnline: true,
  clockNow: "07:55",
  clockSetting: { mode: "photo+location", retentionDays: 90,
    access: "hr" },
  clockViews: [], clockSeq: 1 };

export const minuteOf = (hhmm: string): number =>
  Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

export const hhmmOf = (m: number): string =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60)
    .padStart(2, "0")}`;

/** A person's standing events for one day, in order. */
export function eventsOf(s: Pick<ClockSlice, "clockEvents">,
  employeeId: string, date: string): ClockEvent[] {
  return s.clockEvents.filter((e) => e.employeeId === employeeId &&
    e.date === date && !e.undone).reverse();
}

export function reduceClock<S extends ClockSlice>(s: S, a: ClockAction): S {
  switch (a.type) {
    case "clock-consent":
      return { ...s, clockConsent: { ...s.clockConsent,
        [a.employeeId]: { agreed: a.agreed, on: a.on,
          noticeVersion: a.noticeVersion } } };
    case "clock-consent-withdraw":
      return { ...s, clockConsent: { ...s.clockConsent,
        [a.employeeId]: { agreed: false, on: a.on,
          noticeVersion: s.clockConsent[a.employeeId]?.noticeVersion
            ?? 1 } } };
    case "clock-event": {
      const d = a.draft;
      // Tracking cannot start before the notice was shown and answered.
      if (s.clockConsent[d.employeeId] === undefined) return s;
      if (!mayDo(phaseOf(eventsOf(s, d.employeeId, d.date)), d.kind)) {
        return s;
      }
      const ev: ClockEvent = { ...d, id: `clk-${s.clockSeq}`,
        queued: !s.clockOnline, deviceTime: !s.clockOnline, undone: false };
      return { ...s, clockSeq: s.clockSeq + 1,
        clockEvents: [ev, ...s.clockEvents],
        clockPaused: d.kind === "out" || d.kind === "in"
          ? { ...s.clockPaused, [d.employeeId]: false }
          : s.clockPaused };
    }
    case "clock-undo": {
      const e = s.clockEvents.find((x) => x.id === a.id);
      if (e === undefined || e.undone || !undoOpen(e.madeMs, a.nowMs)) {
        return s;
      }
      // Only the latest standing event of that person may be taken back.
      const last = s.clockEvents.find((x) => x.employeeId ===
        e.employeeId && !x.undone);
      if (last?.id !== e.id) return s;
      return { ...s, clockEvents: s.clockEvents.map((x) =>
        x.id === a.id ? { ...x, undone: true } : x) };
    }
    case "clock-pause":
      return { ...s, clockPaused: { ...s.clockPaused,
        [a.employeeId]: true } };
    case "clock-resume":
      return { ...s, clockPaused: { ...s.clockPaused,
        [a.employeeId]: false } };
    case "clock-online": {
      if (!a.online) return { ...s, clockOnline: false };
      const sent = drain(s.clockEvents.map((e) => ({ ...e,
        sent: !e.queued })), true);
      return { ...s, clockOnline: true, clockEvents: s.clockEvents.map(
        (e, i) => sent[i]?.sent === true && e.queued
          ? { ...e, queued: false, deviceTime: false } : e) };
    }
    case "clock-now": return { ...s, clockNow: a.time };
    case "clock-setting": {
      // Turning it on needs a retention period.
      if (a.setting.mode !== "off" && a.setting.retentionDays === null) {
        return s;
      }
      return { ...s, clockSetting: a.setting };
    }
    case "clock-photo-view":
      return { ...s, clockViews: [{ id: `cv-${s.clockViews.length + 1}`,
        eventId: a.eventId, by: a.by, on: a.on }, ...s.clockViews] };
  }
}
