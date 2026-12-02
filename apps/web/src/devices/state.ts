import type {
  DeviceKind,
  NormalPunch,
} from "@payroll/time-client/devices";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";

/**
 * Attendance devices: the registry of readers and the punches they
 * sent, waiting to be matched to a person. The slice starts empty (no
 * device, no punch), so the default story is unchanged until someone
 * registers a device or imports punches. Nothing here reads a clock:
 * each action carries its own date. Punches are never deleted; a
 * decline keeps the punch with its reason.
 */
export type DeviceStatus = "active" | "disabled";

export interface DeviceRec {
  /** The device's code, unique ("NG-HQ-01"). */
  code: string;
  site: string;
  kind: DeviceKind;
  /** The adapter that reads its lines (time-client/devices). */
  adapterId: string;
  status: DeviceStatus;
  addedOn: string;
}

export type PunchState = "awaiting" | "matched" | "declined";

export interface PunchRec extends NormalPunch {
  id: string;
  state: PunchState;
  employeeId: string | null;
  /** Matched by the badge rule, or picked by a person. */
  how: "auto" | "pick" | null;
  declineReason: string | null;
  /** The import it came in (`imp-3`). */
  batch: string;
}

export interface DevSlice {
  punchDevices: DeviceRec[];
  devicePunches: PunchRec[];
  /** Imports so far; the next batch and punch ids follow it. */
  deviceSeq: number;
}

export const DEV_INITIAL: DevSlice = { punchDevices: [],
  devicePunches: [], deviceSeq: 0 };

export type DevAction =
  | { type: "dev-add"; device: DeviceRec }
  | { type: "dev-edit"; code: string; site: string; kind: DeviceKind;
    adapterId: string }
  | { type: "dev-status"; code: string; status: DeviceStatus }
  | { type: "dev-import"; punches: NormalPunch[]; duplicates: number;
    source: string }
  | { type: "dev-match"; matches: { id: string; employeeId: string;
    how: "auto" | "pick" }[] }
  | { type: "dev-decline"; id: string; reason: string }
  | { type: "dev-reopen"; id: string };

const setPunch = (s: DevSlice, id: string,
  f: (p: PunchRec) => PunchRec): PunchRec[] =>
  s.devicePunches.map((p) => (p.id === id ? f(p) : p));

function importPunches(s: DevSlice, a: Extract<DevAction,
  { type: "dev-import" }>): DevSlice {
  const seq = s.deviceSeq + 1;
  const base = s.devicePunches.length;
  const added: PunchRec[] = a.punches.map((p, i) => ({ ...p,
    id: `dp-${seq}-${base + i + 1}`, state: "awaiting", employeeId: null,
    how: null, declineReason: null, batch: `imp-${seq}` }));
  return { ...s, deviceSeq: seq,
    devicePunches: [...s.devicePunches, ...added] };
}

export function reduceDevices<S extends DevSlice>(s: S, a: DevAction): S {
  switch (a.type) {
    case "dev-add":
      if (s.punchDevices.some((d) => d.code === a.device.code)) return s;
      return { ...s, punchDevices: [...s.punchDevices, a.device] };
    case "dev-edit":
      return { ...s, punchDevices: s.punchDevices.map((d) =>
        d.code === a.code ? { ...d, site: a.site, kind: a.kind,
          adapterId: a.adapterId } : d) };
    case "dev-status":
      return { ...s, punchDevices: s.punchDevices.map((d) =>
        d.code === a.code ? { ...d, status: a.status } : d) };
    case "dev-import":
      return { ...s, ...importPunches(s, a) };
    case "dev-match": {
      let list = s.devicePunches;
      for (const m of a.matches) {
        list = setPunch({ ...s, devicePunches: list }, m.id, (p) =>
          p.state !== "awaiting" ? p : { ...p, state: "matched",
            employeeId: m.employeeId, how: m.how });
      }
      return { ...s, devicePunches: list };
    }
    case "dev-decline":
      // The one rule for every decline: no valid reason, no decline.
      if (!isDeclineReason(a.reason)) return s;
      return { ...s, devicePunches: setPunch(s, a.id, (p) =>
        p.state !== "awaiting" ? p : { ...p, state: "declined",
          declineReason: cleanReason(a.reason) }) };
    case "dev-reopen":
      return { ...s, devicePunches: setPunch(s, a.id, (p) => ({ ...p,
        state: "awaiting", employeeId: null, how: null,
        declineReason: null })) };
  }
}
