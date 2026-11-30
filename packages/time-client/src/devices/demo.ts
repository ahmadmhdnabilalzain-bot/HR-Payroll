import { clockTime } from "./fields";
import type { NormalPunch } from "./types";

/**
 * The Demo device: punches made from the demo's own date, with no
 * randomness. The same date, device and badges always give the same
 * lines: an in and an out for each badge, minutes spread by the
 * badge's place in the list, and one badge no one holds, so the match
 * screen has something to explain.
 */
export const DEMO_STRAY_BADGE = "9999";

const at = (day: string, minutes: number): string => {
  const t = clockTime(Math.floor(minutes / 60), minutes % 60);
  return `${day}T${t ?? "00:00:00"}`;
};

export function demoPunches(asOf: string, deviceCode: string,
  badges: readonly string[]): NormalPunch[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf)) {
    throw new Error(`demoPunches: asOf must be YYYY-MM-DD, got ${asOf}`);
  }
  const out: NormalPunch[] = [];
  badges.forEach((badge, i) => {
    const inAt = 7 * 60 + 40 + ((i * 7) % 35);
    const outAt = 16 * 60 + 30 + ((i * 11) % 50);
    out.push({ deviceCode, badge, at: at(asOf, inAt), direction: "in" },
      { deviceCode, badge, at: at(asOf, outAt), direction: "out" });
  });
  out.push({ deviceCode, badge: DEMO_STRAY_BADGE,
    at: at(asOf, 8 * 60 + 12), direction: "in" });
  return out;
}

/** The Demo device's punches as Standard CSV lines (import preview). */
export function demoCsv(punches: readonly NormalPunch[]): string {
  return ["device,badge,time,direction", ...punches.map((p) =>
    `${p.deviceCode},${p.badge},${p.at},${p.direction ?? ""}`)]
    .join("\n");
}
