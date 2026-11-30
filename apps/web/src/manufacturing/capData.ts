import { addDays } from "@payroll/engine";
import { capacityLoad, finiteSchedule, type LoadJob, type Placed,
  type SchedJob } from "./math/capacity";
import { opMinutes } from "./math/routing";
import { isWorkDay } from "./ops-util";
import type { MfgState } from "./model";
import { routingFor } from "./world";

export const DAYS = 14;

/** In-house steps still to do on released and in-progress orders. */
export function remainingJobs(m: MfgState, today: string) {
  const load: LoadJob[] = [];
  const sched: SchedJob[] = [];
  for (const o of m.orders) {
    if (o.state !== "released" && o.state !== "inprogress") continue;
    const ops = routingFor(m, o.partId)?.ops ?? [];
    for (const op of ops) {
      const run = o.ops.find((x) => x.seq === op.seq);
      if (op.supplier !== "" || run === undefined ||
        run.state !== "todo") continue;
      const minutes = opMinutes(op, o.qty);
      load.push({ orderId: o.id, wcId: op.wcId, minutes,
        start: o.start > today ? o.start : today });
      sched.push({ orderId: o.id, seq: op.seq, wcId: op.wcId, minutes,
        due: o.due });
    }
  }
  return { load, sched };
}

/** The load grid and the finite schedule, as at `today`. */
export function capacityOf(m: MfgState, today: string) {
  const { load, sched } = remainingJobs(m, today);
  const centres = m.centres.map((c) => ({ id: c.id,
    minutesPerDay: c.minutesPerDay }));
  const grid = capacityLoad({ asOf: today, days: DAYS, centres,
    jobs: load, workDays: isWorkDay });
  let placed: Placed[] = [];
  try {
    placed = finiteSchedule({ asOf: today, centres, jobs: sched,
      workDays: isWorkDay, limitDays: 400 });
  } catch { placed = []; }
  return { grid, placed, load, end: addDays(today, DAYS - 1) };
}
