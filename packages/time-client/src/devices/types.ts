/**
 * Attendance devices: the one shape every reader's raw line becomes.
 * Pure data. The vendors named in this folder are fictional; no real
 * product is named and no compatibility is claimed.
 */
export type DeviceKind = "face" | "fingerprint" | "kiosk" | "card";
export const DEVICE_KINDS: readonly DeviceKind[] = ["face", "fingerprint",
  "kiosk", "card"];

export type PunchDirection = "in" | "out";

/** One punch as the app keeps it, whatever the device sent. */
export interface NormalPunch {
  /** The device's code in the registry ("NG-HQ-01"). */
  deviceCode: string;
  /** The badge, card or enrolment number, as sent (trimmed). */
  badge: string;
  /** The device's local wall time, `YYYY-MM-DDTHH:MM:SS` (Dubai). */
  at: string;
  /** In or out when the device says; null when it does not. */
  direction: PunchDirection | null;
}

/** Why one line could not be read: a stable code, never prose. */
export type LineProblem = "fields" | "device" | "badge" | "date" | "time" |
  "direction" | "format";

export interface LineError {
  /** 1-based line number in the text given. */
  line: number;
  text: string;
  problem: LineProblem;
}

export interface ParsedLine {
  line: number;
  punch: NormalPunch;
}

export interface ParseResult {
  adapterId: string;
  punches: ParsedLine[];
  errors: LineError[];
}

/**
 * One reader family. `parseLine` reads one non-blank line: the punch,
 * a problem code, or null for a header line it recognises.
 */
export interface DeviceAdapter {
  id: string;
  /** The family's name on screen (fictional). */
  name: string;
  /** The kinds of device this family makes. */
  kinds: readonly DeviceKind[];
  /** Two example lines, for the import screen and the tests. */
  sample: readonly string[];
  /** True when the line looks like this family's (format detection). */
  looks(line: string): boolean;
  parseLine(line: string): NormalPunch | LineProblem | null;
}
