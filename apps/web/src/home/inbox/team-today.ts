import { liveRow } from "../../clock/model";
import type { TeamTodayRow } from "../../demo/data/home-types";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { K, tr } from "../board/words";

/**
 * The status line in the chosen language, from the record's status
 * and clock-in time (the seed's English line is not shown).
 */
function statusLine(r: TeamTodayRow): string {
  if (r.status === "present") {
    return tr(K.atWorkSince, { time: r.clockTime ?? "" });
  }
  if (r.status === "leave") return tr("inbox.teamOnLeave");
  if (r.status === "absent-unpaid") return tr(K.teamAway);
  return tr(K.teamNoRecord);
}

/**
 * The manager's people today: the attendance record, with the clock
 * laid over it for anyone the clock decides (someone who has clocked
 * in, or who starts the day not yet in). The employee's own Home reads
 * the same clock, so "at work" means the same on both.
 */
export function teamTodayRows(d: DemoData, s: DemoState): TeamTodayRow[] {
  return d.home.teamToday(personFor(d, "manager")).map((r) => {
    const live = liveRow(d, s, r.employeeId);
    if (live === null) return { ...r, statusText: statusLine(r) };
    if (live.presence === "present" || live.presence === "late") {
      return { ...r, status: "present", statusText: tr(K.atWorkSince,
        { time: live.clockIn ?? "" }) };
    }
    return { ...r, status: "no-record", statusText: tr(K.noAttendance) };
  });
}
