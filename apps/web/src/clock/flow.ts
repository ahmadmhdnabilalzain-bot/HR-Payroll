import {
  photoLabel,
  type ClockKind,
  type Gap,
} from "@payroll/time-client/clock";
import type { ClockPlace } from "../demo/data/clock-types";
import { geofence, type Geofence } from "./geo-rules";
import {
  DeviceError,
  type CameraSession,
  type FileServicePort,
  type PlacePort,
} from "./ports";

/**
 * What one clock event takes from the device, in this order: one
 * location fix (only when the company, the notice and the person all
 * allow it, and only when attendance is logged), then one still with the
 * time and the site burned into it, sent to the file service. A refusal
 * or a missing device never stops the clock event: it becomes a gap
 * with its reason, and HR is told. Nothing here loops or watches.
 */
export interface CaptureRules {
  photo(kind: ClockKind): boolean;
  place(kind: ClockKind): boolean;
}

export interface CaptureInput {
  kind: ClockKind;
  rules: CaptureRules;
  places: readonly ClockPlace[];
  /** "08:02" on the demo clock; the server's time in the real product. */
  time: string;
  deviceTime: boolean;
  /** The live camera, open since the sheet showed it; null when none. */
  camera: CameraSession | null;
  /** Why the camera could not open, when it did not. */
  cameraGap: Gap | null;
  /** Geofence on: the site the sheet checked, or null when outside it. */
  geoSite?: string | null;
}

export interface Captured {
  geo: Geofence;
  accuracyM: number | null;
  photoRef: string | null;
  gaps: Gap[];
}

export async function captureOnce(i: CaptureInput, place: PlacePort | null,
  vault: FileServicePort): Promise<Captured> {
  const gaps: Gap[] = [];
  let geo: Geofence = { kind: "unknown" };
  let accuracyM: number | null = null;
  if (i.rules.place(i.kind)) {
    try {
      if (place === null) throw new DeviceError("missing");
      const r = await place.read();
      accuracyM = Math.round(r.accuracyM);
      geo = geofence(r, i.places);
    } catch (e) {
      gaps.push(e instanceof DeviceError && e.why === "refused"
        ? "location-refused" : "no-location");
    }
  }
  let photoRef: string | null = null;
  if (i.rules.photo(i.kind)) {
    if (i.camera === null) gaps.push(i.cameraGap ?? "no-camera");
    else {
      try {
        const site = i.geoSite !== undefined
          ? i.geoSite ?? "away from site"
          : geo.kind === "at" ? geo.place.name
          : geo.kind === "away" ? "away from site" : "site not read";
        const label = photoLabel(i.time, site, i.deviceTime);
        const url = await i.camera.snap(label);
        photoRef = await vault.put(url, { label, time: i.time,
          site: geo.kind === "at" ? geo.place.name : null, accuracyM,
          deviceTime: i.deviceTime });
      } catch {
        gaps.push("no-camera");
      }
    }
  }
  return { geo, accuracyM, photoRef, gaps };
}
