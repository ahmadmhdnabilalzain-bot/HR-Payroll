/**
 * Employee attendance-logging rules, pure: the order of clock events, the
 * consent and policy gates for a one-off location reading, the geofence check,
 * late and early flags, the offline queue, the two-minute undo and the
 * tracking indicator. No clock, storage or network is read here: the app
 * passes times in and supplies the one location reading itself.
 */

export type ClockKind = "in" | "break-start" | "break-end" | "out";

/** The day as the person is in it. */
export type ClockPhase = "not-in" | "working" | "on-break" | "done";

/** Minutes from midnight of one event, in clock order. */
export interface TimedEvent { kind: ClockKind; minute: number }

/** Which events may come next from each phase. */
const NEXT: Record<ClockPhase, readonly ClockKind[]> = {
  "not-in": ["in"],
  working: ["break-start", "out"],
  "on-break": ["break-end"],
  done: [],
};

const STEP: Record<ClockKind, ClockPhase> = {
  in: "working", "break-start": "on-break", "break-end": "working",
  out: "done",
};

export function phaseOf(events: readonly { kind: ClockKind }[])
  : ClockPhase {
  return events.reduce<ClockPhase>((p, e) => NEXT[p].includes(e.kind)
    ? STEP[e.kind] : p, "not-in");
}

export const nextKinds = (phase: ClockPhase): readonly ClockKind[] =>
  NEXT[phase];

export const mayDo = (phase: ClockPhase, kind: ClockKind): boolean =>
  NEXT[phase].includes(kind);

/** Minutes worked: in to out, less the breaks; an open day counts to `now`. */
export function workedMinutes(events: readonly TimedEvent[], now: number)
  : number {
  let worked = 0;
  let since: number | null = null;
  for (const e of events) {
    if (e.kind === "in" || e.kind === "break-end") since = e.minute;
    else if (since !== null) {
      worked += Math.max(0, e.minute - since);
      since = null;
    }
  }
  return since === null ? worked : worked + Math.max(0, now - since);
}

/** The closed spans worked, for the engine's day sheet; an open span
 * (still working) is left out and the sheet is told the record is open. */
export function spansOf(events: readonly TimedEvent[])
  : { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  let since: number | null = null;
  for (const e of events) {
    if (e.kind === "in" || e.kind === "break-end") since = e.minute;
    else if (since !== null && e.minute > since) {
      out.push({ start: since, end: e.minute });
      since = null;
    } else since = null;
  }
  return out;
}

/** Minutes spent on breaks so far; an open break counts to `now`. */
export function breakMinutes(events: readonly TimedEvent[], now: number)
  : number {
  let total = 0;
  let from: number | null = null;
  for (const e of events) {
    if (e.kind === "break-start") from = e.minute;
    else if (e.kind === "break-end" && from !== null) {
      total += Math.max(0, e.minute - from);
      from = null;
    }
  }
  return from === null ? total : total + Math.max(0, now - from);
}

/* ------------------------------ Location ------------------------- */

export interface Place { id: string; name: string; lat: number;
  lng: number; radiusM: number }

export interface Reading { lat: number; lng: number; accuracyM: number }

const EARTH_M = 6371000;
const rad = (d: number): number => d * Math.PI / 180;

/** Great-circle distance in metres (haversine). */
export function distanceM(a: { lat: number; lng: number },
  b: { lat: number; lng: number }): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) *
    Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export type Geofence =
  | { kind: "at"; place: Place; distanceM: number }
  | { kind: "away"; nearest: Place; distanceM: number }
  | { kind: "unknown" };

/** At a site when inside its radius (the reading's accuracy is not
 * added: an unsure reading is not given the benefit of the doubt). */
export function geofence(r: Reading | null, places: readonly Place[])
  : Geofence {
  if (r === null || places.length === 0) return { kind: "unknown" };
  const ranked = places.map((p) => ({ p, d: distanceM(r, p) }))
    .sort((a, b) => a.d - b.d);
  const best = ranked[0]!;
  return best.d <= best.p.radiusM
    ? { kind: "at", place: best.p, distanceM: Math.round(best.d) }
    : { kind: "away", nearest: best.p, distanceM: Math.round(best.d) };
}

/** What the company allows, and what the person agreed to. */
export interface LocationRules {
  /** The company policy: a reading when attendance is logged. */
  policyAllows: boolean;
  noticeSeen: boolean;
  /** The person's own, separate choice about location. */
  locationConsent: boolean;
}

/** A reading may be taken only when all three hold. Breaks never. */
export function mayReadLocation(r: LocationRules, kind: ClockKind)
  : boolean {
  return (kind === "in" || kind === "out") && r.policyAllows &&
    r.noticeSeen && r.locationConsent;
}

/* ------------------------------ Lateness ------------------------- */

export interface Flags { lateMinutes: number; earlyMinutes: number }

/** Late when in after start plus grace; early when out before end less
 * grace. The minutes shown are from the shift edge, not the grace. */
export function flagsFor(shift: { start: number; end: number } | null,
  graceMinutes: number, inMinute: number | null, outMinute: number | null)
  : Flags {
  if (shift === null) return { lateMinutes: 0, earlyMinutes: 0 };
  const late = inMinute === null ? 0 : inMinute - shift.start;
  const early = outMinute === null ? 0 : shift.end - outMinute;
  return { lateMinutes: late > graceMinutes ? late : 0,
    earlyMinutes: early > graceMinutes ? early : 0 };
}

/** Minutes after the shift's end counted as extra time (before any
 * approval; the engine's day sheet decides what is paid). */
export const extraMinutes = (shiftEnd: number, outMinute: number): number =>
  Math.max(0, outMinute - shiftEnd);

/* ------------------------------ Offline queue -------------------- */

export interface Queued { id: string; sent: boolean }

/** Events saved on the device wait until the device is online. */
export function drain<T extends Queued>(queue: readonly T[], online: boolean)
  : T[] {
  return online ? queue.map((q) => q.sent ? q : { ...q, sent: true })
    : [...queue];
}

export const waiting = (queue: readonly Queued[]): number =>
  queue.filter((q) => !q.sent).length;

/* ------------------------------ Undo ----------------------------- */

export const UNDO_SECONDS = 120;

/** An event may be taken back for two minutes after it was made. */
export function undoOpen(madeMs: number, nowMs: number,
  windowSeconds: number = UNDO_SECONDS): boolean {
  const gone = nowMs - madeMs;
  return gone >= 0 && gone <= windowSeconds * 1000;
}

export const undoSecondsLeft = (madeMs: number, nowMs: number,
  windowSeconds: number = UNDO_SECONDS): number =>
  Math.max(0, Math.ceil((madeMs + windowSeconds * 1000 - nowMs) / 1000));

/* ------------------------------ Indicator ------------------------ */

export interface TrackingSession {
  consented: boolean;
  phase: ClockPhase;
  paused: boolean;
}

/** Tracking runs while a consented person is working and not paused. */
export const trackingOn = (s: TrackingSession): boolean =>
  s.consented && s.phase === "working" && !s.paused;

export interface Bar { visible: boolean; text: string;
  action: "pause" | "resume" | null }

/**
 * The bar the app must draw whenever tracking is on, and while it is
 * paused. Tracking may not start unless this bar can be drawn.
 */
export function indicatorBar(s: TrackingSession): Bar {
  if (trackingOn(s)) {
    return { visible: true, text: "Time tracking is on", action: "pause" };
  }
  if (s.consented && s.paused && (s.phase === "working" ||
    s.phase === "on-break")) {
    return { visible: true, text: "Time tracking is paused",
      action: "resume" };
  }
  return { visible: false, text: "", action: null };
}

/* ------------------------------ Capture mode --------------------- */

/** The company's setting: nothing, a photo, or a photo and a place. */
export type CaptureMode = "off" | "photo" | "photo+location";

export const wantsPhoto = (m: CaptureMode): boolean => m !== "off";
export const wantsLocation = (m: CaptureMode): boolean =>
  m === "photo+location";

export interface PhotoRules { mode: CaptureMode; noticeSeen: boolean;
  agreed: boolean }

/** One photo when attendance is logged; never on a break. */
export function mayTakePhoto(r: PhotoRules, kind: ClockKind): boolean {
  return (kind === "in" || kind === "out") && wantsPhoto(r.mode) &&
    r.noticeSeen && r.agreed;
}

/** Why a wanted photo or place is missing. */
export type Gap = "not-agreed" | "no-camera" | "camera-refused" |
  "no-location" | "location-refused";

/** HR is flagged whenever a wanted capture is missing. */
export const needsFlag = (gaps: readonly Gap[]): boolean => gaps.length > 0;

/** The label burned into the photo: time, then site. */
export function photoLabel(time: string, site: string,
  deviceTime: boolean): string {
  return `${time}${deviceTime ? " (device time)" : ""} | ${site}`;
}

// Pure location-trail and streak rules, re-exported for the web app.
export * from "./location-trail";
export * from "./streaks";
