import { mirrorGeo } from "../clock/geo-mirror";
import {
  drain,
  mayDo,
  phaseOf,
  undoOpen,
  type CaptureMode,
  type ClockKind,
  type Gap,
} from "@payroll/time-client/clock";
import type { SiteRule } from "@payroll/time-client/clock";

/**
 * Employee attendance logging (apps/web/src/clock). One slice in the demo
 * store:
 * clock events with where they were made, the person's answer to the
 * notice, the pause switch, the offline flag, the demo clock, the
 * company's capture setting and the geofence setting. No coordinates
 * and no picture are kept here: only the site's name, the distance and
 * the accuracy. The picture lives behind the vault port
 * (clock/vault.ts) and is named here by a reference. Nothing here reads
 * a clock: every action carries its own time.
 */

/** What a site does with a clock-in that is not inside it. */
export type GeoRule = SiteRule;

/** Which people a site's rule applies to. */
export type GeoPeople = "all" | "hq" | "branch";

/** Which shifts a site's rule applies to. */
export type GeoShifts = "all" | "day" | "late-night";

/** The demo's location reading, chosen by the demo, never read. */
export type DemoFix = "hq-inside" | "hq-180m" | "branch-inside" |
  "denied";

/** Where a clock-in's reading put the person, when geofence is on. */
export type GeoOutcome = "inside" | "outside" | "unreliable" | "none";

export interface GeoSiteRule {
  placeId: string;
  rule: GeoRule;
  people: GeoPeople;
  shifts: GeoShifts;
}

export interface GeoSetting {
  on: boolean;
  rules: GeoSiteRule[];
  demoFix: DemoFix;
  /** Ruling 12: refuse every outside or unplaced clock-in (off = record
   * and flag for review, the default). */
  refuseOutside: boolean;
}

/** An HR override of a flagged or outside clock-in, with its note. */
export interface GeoOverride {
  note: string;
  by: string;
  on: string;
}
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
  /** The site rule that applied, when geofence was on. */
  geoRule: GeoRule | null;
  geoOutcome: GeoOutcome | null;
  /** Allowed although outside (the rule was reason or flag). */
  geoFlagged: boolean;
  override: GeoOverride | null;
  undone: boolean;
}

export type ClockDraft = Omit<ClockEvent, "id" | "queued" | "deviceTime" |
  "undone" | "override">;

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
  clockGeo: GeoSetting;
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
  | { type: "clock-photo-view"; eventId: string; by: string; on: string }
  | { type: "geo-switch"; on: boolean; by: string; when: string }
  | { type: "geo-refuse"; on: boolean; by: string; when: string }
  | { type: "geo-rule"; rule: GeoSiteRule; by: string; when: string }
  | { type: "geo-demo-fix"; demoFix: DemoFix }
  | { type: "geo-override"; eventId: string; note: string; by: string;
    on: string };

/** The longest note an HR override keeps. */
export const GEO_NOTE_MAX = 200;

/** The demo company's setting: on, for the demo tenant only. */
export const CLOCK_INITIAL: ClockSlice = {
  clockEvents: [], clockConsent: {}, clockPaused: {}, clockOnline: true,
  clockNow: "07:55",
  clockSetting: { mode: "photo+location", retentionDays: 90,
    access: "hr" },
  clockViews: [], clockSeq: 1,
  clockGeo: { on: false, demoFix: "hq-inside", refuseOutside: false,
    rules: [
    { placeId: "hq-abu-dhabi", rule: "block", people: "all",
      shifts: "all" },
    { placeId: "br-khalidiya", rule: "reason", people: "branch",
      shifts: "all" },
    { placeId: "br-al-ain", rule: "flag", people: "all",
      shifts: "all" },
  ] } };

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
        queued: !s.clockOnline, deviceTime: !s.clockOnline, undone: false,
        override: null };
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
    case "geo-switch":
      mirrorGeo(a.on);
      return { ...s, clockGeo: { ...s.clockGeo, on: a.on } };
    case "geo-refuse":
      return { ...s, clockGeo: { ...s.clockGeo, refuseOutside: a.on } };
    case "geo-rule": {
      const i = s.clockGeo.rules.findIndex((r) =>
        r.placeId === a.rule.placeId);
      const rules = i < 0 ? [...s.clockGeo.rules, a.rule]
        : s.clockGeo.rules.map((r, j) => j === i ? a.rule : r);
      return { ...s, clockGeo: { ...s.clockGeo, rules } };
    }
    case "geo-demo-fix":
      return { ...s, clockGeo: { ...s.clockGeo, demoFix: a.demoFix } };
    case "geo-override": {
      const note = a.note.trim().slice(0, GEO_NOTE_MAX);
      if (note === "") return s;
      const override: GeoOverride = { note, by: a.by, on: a.on };
      return { ...s, clockEvents: s.clockEvents.map((e) =>
        e.id === a.eventId ? { ...e, override } : e) };
    }
  }
}
