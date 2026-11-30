import {
  matchPunch,
  punchKey,
  staffBadge,
  type BadgeHolder,
  type MatchOutcome,
} from "@payroll/time-client/devices";
import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import type { DeviceRec, PunchRec } from "./state";

/** Who may open the device pages: HR and the IT manager act, the
 * General manager reads. No pay is shown on any of them. */
export const DEVICE_ROLES: readonly Role[] = ["hr", "gm", "it"];
export const mayOpen = (r: Role): boolean => DEVICE_ROLES.includes(r);
export const mayAct = (r: Role): boolean => r === "hr" || r === "it";

/** Every person on file holds their staff number's digits as a badge. */
export function holders(d: DemoData): BadgeHolder[] {
  return d.people.people().filter((p) => p.status !== "left")
    .map((p) => ({ employeeId: p.id,
      badges: [staffBadge(p.number)].filter((b): b is string =>
        b !== null) }));
}

export function outcomeOf(p: PunchRec, devices: readonly DeviceRec[],
  hs: readonly BadgeHolder[]): MatchOutcome {
  return matchPunch(p, devices, hs);
}

/** The keys already kept, for the duplicate check of an import. */
export const keptKeys = (s: DemoState): Set<string> =>
  new Set(s.devicePunches.map(punchKey));

export interface PunchCounts {
  imported: number;
  matched: number;
  declined: number;
  awaiting: number;
}

export function counts(list: readonly PunchRec[]): PunchCounts {
  const n = (st: PunchRec["state"]) => list.filter((p) =>
    p.state === st).length;
  return { imported: list.length, matched: n("matched"),
    declined: n("declined"), awaiting: n("awaiting") };
}

/** The last punch a device sent, or null (its "last seen"). */
export function lastSeen(code: string, list: readonly PunchRec[])
  : string | null {
  let last: string | null = null;
  for (const p of list) {
    if (p.deviceCode === code && (last === null || p.at > last)) last = p.at;
  }
  return last;
}

/** Awaiting punches that match by themselves, and those that cannot. */
export function splitAwaiting(s: DemoState, d: DemoData) {
  const hs = holders(d);
  const auto: { p: PunchRec; employeeId: string }[] = [];
  const pick: { p: PunchRec; o: Extract<MatchOutcome,
    { kind: "pick" }> }[] = [];
  for (const p of s.devicePunches) {
    if (p.state !== "awaiting") continue;
    const o = outcomeOf(p, s.punchDevices, hs);
    if (o.kind === "auto") auto.push({ p, employeeId: o.employeeId });
    else pick.push({ p, o });
  }
  return { auto, pick };
}

/** Matched punches of one person, newest first (the register tab). */
export const punchesOf = (s: DemoState, employeeId: string): PunchRec[] =>
  s.devicePunches.filter((p) => p.state === "matched" &&
    p.employeeId === employeeId).sort((a, b) => b.at.localeCompare(a.at));
