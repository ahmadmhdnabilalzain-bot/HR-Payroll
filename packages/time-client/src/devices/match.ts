import { badgeKey } from "./fields";
import type { NormalPunch } from "./types";

/** A person and the badges they hold (staff number, enrolments). */
export interface BadgeHolder {
  employeeId: string;
  badges: readonly string[];
}

/** A registered device as the matcher needs it. */
export interface KnownDevice {
  code: string;
  status: "active" | "disabled";
}

export type UnmatchedReason = "unknown-device" | "disabled-device" |
  "no-holder" | "several-holders";

export type MatchOutcome =
  | { kind: "auto"; employeeId: string }
  | { kind: "pick"; reason: UnmatchedReason; candidates: string[] };

/**
 * Who a punch belongs to. Automatic only when the device is registered
 * and active and exactly one person holds the badge; otherwise someone
 * picks (from the candidates when there are some) or declines, and the
 * reason says why it could not be automatic.
 */
export function matchPunch(p: Pick<NormalPunch, "deviceCode" | "badge">,
  devices: readonly KnownDevice[], holders: readonly BadgeHolder[])
  : MatchOutcome {
  const key = badgeKey(p.badge);
  const candidates = holders.filter((h) => h.badges.some((b) =>
    badgeKey(b) === key)).map((h) => h.employeeId);
  const d = devices.find((x) => x.code === p.deviceCode);
  const pick = (reason: UnmatchedReason): MatchOutcome =>
    ({ kind: "pick", reason, candidates });
  if (d === undefined) return pick("unknown-device");
  if (d.status === "disabled") return pick("disabled-device");
  if (candidates.length === 0) return pick("no-holder");
  if (candidates.length > 1) return pick("several-holders");
  return { kind: "auto", employeeId: candidates[0]! };
}

/** The digits of a staff number as a badge ("ZDB-0017" is "0017"). */
export function staffBadge(staffNumber: string): string | null {
  const m = /(\d+)\s*$/.exec(staffNumber);
  return m === null ? null : m[1]!;
}
