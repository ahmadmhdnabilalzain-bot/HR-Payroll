import { describe, expect, it } from "vitest";
import { teamOn, type TeamStatus } from "../../src/clock/team-status";
import { buildDemoData } from "../../src/demo/data/adapter";
import { buildTimeSource } from "../../src/demo/data/time";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { visibleIds } from "../../src/demo/time-off";
import { myTeamTile } from "../../src/home/board/tiles";
import { teamTodayRows } from "../../src/home/inbox/team-today";
import {
  presenceRows,
  rosterIds,
  teamToday,
  type Presence,
} from "../../src/ops/model";

/**
 * The same answer on three screens: Arjun Menon (manager) on the demo day
 * (27 October 2026). The Home card, Attendance today and Team today all
 * read clock/team-status.ts, so they must name the same people in the
 * same statuses and count the same.
 */
const d = buildDemoData();
const t = buildTimeSource().data;
const MANAGER = "emp-016";
const manager = (clockNow: string): DemoState => ({ ...INITIAL,
  role: "manager", clockNow });

const STATUS: Record<Presence, TeamStatus> = { present: "in", late: "late",
  leave: "on-leave", "not-yet": "not-recorded", absent: "absent",
  remote: "in" };

/** Each screen's view as id and status, sorted by id. */
function threeViews(s: DemoState) {
  const ids = rosterIds(d, s, new Set(visibleIds(d, s)));
  const byId = (a: { id: string } | { employeeId: string }) => a;
  void byId;
  const home = teamTodayRows(d, s).map((r) => [r.employeeId, r.status]);
  const attendance = presenceRows(d, s, ids).map((r) => [r.id,
    STATUS[r.presence]]);
  const team = teamToday(t, d, s, ids).map((r) => [r.id,
    STATUS[r.presence]]);
  const sort = (xs: (string | TeamStatus)[][]) =>
    [...xs].sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  return { home: sort(home), attendance: sort(attendance),
    team: sort(team), ids };
}

describe("Arjun Menon on the demo day gets one answer", () => {
  it("names the same direct reports in the same statuses, at 07:55", () => {
    const v = threeViews(manager("07:55"));
    expect(v.attendance).toEqual(v.home);
    expect(v.team).toEqual(v.home);
    expect(v.home).toEqual([
      ["emp-017", "in"], ["emp-018", "in"], ["emp-019", "in"],
      ["emp-020", "not-recorded"],
    ]);
    expect(v.ids).not.toContain(MANAGER);
  });

  it("agrees again at 17:00, when Nimal's day has ended", () => {
    const v = threeViews(manager("17:00"));
    expect(v.attendance).toEqual(v.home);
    expect(v.team).toEqual(v.home);
    expect(v.home.at(-1)).toEqual(["emp-020", "absent"]);
  });

  it("counts the same: 3 of 4 in, Nimal Perera not recorded", () => {
    const s = manager("07:55");
    const home = teamOn(d, s, MANAGER);
    const inCount = home.filter((r) => r.status === "in" ||
      r.status === "late").length;
    expect(inCount).toBe(3);
    expect(home.length).toBe(4);
    const tile = myTeamTile({ d, s });
    expect(tile).toMatchObject({ count: 3, unit: "of 4 in",
      worst: "Nimal Perera: Not recorded" });
  });

  it("Jose Reyes is in at 08:03 on every screen", () => {
    const s = manager("07:55");
    const home = teamTodayRows(d, s).find((r) => r.employeeId ===
      "emp-017");
    expect(home).toMatchObject({ name: "Jose Reyes", status: "in",
      clockIn: "08:03" });
    expect(presenceRows(d, s, ["emp-017"])[0]).toMatchObject({
      presence: "present", clockIn: "08:03" });
  });
});
