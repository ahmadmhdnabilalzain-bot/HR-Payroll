import {
  NEXT_PERIOD,
  isWorkingDay,
  monthDates,
  type AttendanceDay,
} from "@payroll/demo-data";
import {
  count,
  idOf,
  tokenOf,
  type LoginName,
  type SeedCtx,
  type SeedStep,
} from "../context";

const utc = (local: string) => new Date(local).toISOString();

/** Logins that are employees: corrections are self-service only. */
const SELF: readonly LoginName[] = ["employee", "manager", "hr"];

async function day(ctx: SeedCtx, who: LoginName, d: AttendanceDay)
  : Promise<void> {
  const r = await ctx.api.call("createCorrectionRequest",
    tokenOf(ctx, who), ctx.company, { body: { date: d.date,
      clockIn: utc(d.clockIn!), clockOut: utc(d.clockOut!),
      reason: "Demo attendance import (fictional)" } });
  await ctx.api.call("approveCorrectionRequest", tokenOf(ctx, "owner"),
    ctx.company, { params: { id: r.id } });
  count(ctx, "attendanceDays");
}

/**
 * October attendance for the three logins that are employees, as
 * their own correction requests the owner approves: the API takes
 * attendance only from the person (clock-in or correction), so this
 * is the sample; every employee's month is in demo-data.
 */
export const attendanceStep: SeedStep = {
  name: "attendance", at: "2026-11-01T05:00:00.000Z",
  async run(ctx) {
    for (const who of SELF) {
      const me = ctx.logins[who]!.employeeId!;
      for (const d of ctx.demo.attendance) {
        if (d.employeeId === me && d.status === "present") {
          await day(ctx, who, d);
        }
      }
    }
    const emp = tokenOf(ctx, "employee");
    const s = await ctx.api.call("prepareTimesheet", emp, ctx.company,
      { body: { year: 2026, month: 10 } });
    await ctx.api.call("submitTimesheet", emp, ctx.company,
      { params: { id: s.id } });
    count(ctx, "timesheets.submitted");
  },
};

/** The department whose November roster is published (the sample). */
function sampleDept(ctx: SeedCtx): string {
  const emp = ctx.logins.employee!.employeeId!;
  return ctx.demo.employees.find((e) => e.id === emp)!.departmentId;
}

/** A site, a day shift and November's published roster (sample). */
export const rosterStep: SeedStep = {
  name: "roster", at: "2026-11-01T09:00:00.000Z",
  async run(ctx) {
    const owner = tokenOf(ctx, "owner");
    await ctx.api.call("createWorkSite", owner, ctx.company, { body: {
      name: "Head office (demo)", point: { lat: 25.2048, lng: 55.2708 },
      radiusM: 200 } });
    const t = await ctx.api.call("createShiftTemplate", owner, ctx.company,
      { body: { name: "Day shift", start: "08:00", end: "17:00",
        breakMinutes: 60 } });
    const dept = sampleDept(ctx);
    const people = ctx.demo.employees.filter((e) =>
      e.departmentId === dept && e.joiningDate <= "2026-11-01");
    const dates = monthDates(NEXT_PERIOD.year, NEXT_PERIOD.month)
      .filter(isWorkingDay);
    const slot = { kind: "shift", shiftTemplateId: t.id };
    await ctx.api.call("putRosterEntries", owner, ctx.company, { body: {
      entries: people.flatMap((e) => dates.map((date) => ({
        employeeId: idOf(ctx, e.id), date, slot }))) } });
    await ctx.api.call("publishRoster", owner, ctx.company, { body: {
      from: dates[0], to: dates.at(-1) } });
    count(ctx, "rosterDays", people.length * dates.length);
  },
};
