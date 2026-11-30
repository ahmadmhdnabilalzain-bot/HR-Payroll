import { matchPunch } from "@payroll/time-client/devices";
import type { NormalPunch } from "@payroll/time-client/devices";
import { holders } from "../devices/model";
import type { DemoData } from "./data/types";
import type { Action, DemoState } from "./state";

/**
 * Time seeded for the films and the live demo: a week of punches from
 * the head office readers, two punches that need a person to decide,
 * one missed punch, and the work-from-home agent with its consent
 * states and a week of days. Made with the app's own actions, as
 * history-seed.ts does. Informational only: nothing here reaches a
 * pay figure, and nothing is waiting in an inbox queue that the
 * headline counts read. Fictional (Zarqan Demo Bank), dated up to the
 * demo's day.
 */
type Reduce = (s: DemoState, a: Action) => DemoState;

const DAYS = ["2026-10-19", "2026-10-20", "2026-10-21", "2026-10-22",
  "2026-10-23", "2026-10-26"] as const;
const PEOPLE = 9;
/** The missed punch: this person, this day, no "out". */
const MISSED_DAY = "2026-10-22";
const MISSED_AT = 3;

const hhmm = (m: number): string => `${String(Math.floor(m / 60))
  .padStart(2, "0")}:${String(m % 60).padStart(2, "0")}:00`;

function punchesFor(badges: readonly string[], day: string, di: number)
  : NormalPunch[] {
  const out: NormalPunch[] = [];
  badges.forEach((badge, i) => {
    const code = i % 3 === 2 ? "HP-HQ-02" : "NG-HQ-01";
    const inAt = 7 * 60 + 40 + ((i * 7 + di * 3) % 35);
    const outAt = 16 * 60 + 30 + ((i * 11 + di * 5) % 50);
    out.push({ deviceCode: code, badge, at: `${day}T${hhmm(inAt)}`,
      direction: "in" });
    if (day === MISSED_DAY && i === MISSED_AT) return;
    out.push({ deviceCode: code, badge, at: `${day}T${hhmm(outAt)}`,
      direction: "out" });
  });
  return out;
}

function seedDevices(s0: DemoState, d: DemoData, reduce: Reduce)
  : DemoState {
  let s = s0;
  const add = (code: string, site: string, kind: "face" | "fingerprint" |
    "card", adapterId: string, status: "active" | "disabled"): void => {
    s = reduce(s, { type: "dev-add", device: { code, site, kind,
      adapterId, status, addedOn: "2026-09-01" } });
  };
  add("NG-HQ-01", "Head office, main entrance", "face", "northgate",
    "active");
  add("HP-HQ-02", "Head office, ground floor", "fingerprint", "halcyon",
    "active");
  add("OR-HQ-03", "Head office, car park gate", "card", "orbit",
    "disabled");
  const hs = holders(d);
  const team = hs.slice(0, PEOPLE);
  const badges = team.map((h) => h.badges[0]!)
    .filter((b) => b !== undefined);
  const devices = s.punchDevices;
  DAYS.forEach((day, di) => {
    let list = punchesFor(badges, day, di);
    if (day === "2026-10-26") {
      // Two punches no one can match without a decision: a badge no one
      // holds, and a card at a gate whose reader is switched off.
      list = [...list,
        { deviceCode: "NG-HQ-01", badge: "7312", at: `${day}T08:05:00`,
          direction: "in" },
        { deviceCode: "OR-HQ-03", badge: badges[1]!, at: `${day}T08:20:00`,
          direction: "in" }];
    }
    const before = s.devicePunches.length;
    s = reduce(s, { type: "dev-import", punches: list, duplicates: 0,
      source: "Northgate FacePoint" });
    const matches: { id: string; employeeId: string; how: "auto" }[] = [];
    for (const p of s.devicePunches.slice(before)) {
      const o = matchPunch(p, devices, hs);
      if (o.kind === "auto") matches.push({ id: p.id,
        employeeId: o.employeeId, how: "auto" });
    }
    s = reduce(s, { type: "dev-match", matches });
  });
  return s;
}

function seedWfh(s0: DemoState, d: DemoData, reduce: Reduce): DemoState {
  const ids = d.files.clock.wfh().filter((r) => r.allowed > 0)
    .map((r) => r.employeeId);
  const on = "2026-10-27";
  let s = s0;
  ids.slice(0, 3).forEach((id) => {
    s = reduce(s, { type: "wfha-consent", decision: "granted",
      employeeId: id, on: "2026-10-19" });
    s = reduce(s, { type: "wfha-history", employeeId: id, on });
  });
  const declined = ids[3];
  if (declined !== undefined) {
    s = reduce(s, { type: "wfha-consent", decision: "declined",
      employeeId: declined, on: "2026-10-20" });
  }
  const withdrawn = ids[4];
  if (withdrawn !== undefined) {
    s = reduce(s, { type: "wfha-consent", decision: "granted",
      employeeId: withdrawn, on: "2026-10-12" });
    s = reduce(s, { type: "wfha-withdraw", archive: false,
      employeeId: withdrawn, on: "2026-10-23" });
  }
  return s;
}

/** Apply the time seed to a fresh state (the bank's own company only). */
export function seedTime(s0: DemoState, d: DemoData, reduce: Reduce)
  : DemoState {
  if (!d.people.bankRoster) return s0;
  return seedWfh(seedDevices(s0, d, reduce), d, reduce);
}
