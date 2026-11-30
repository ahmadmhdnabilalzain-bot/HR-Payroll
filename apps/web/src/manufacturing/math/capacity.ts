import { EngineError, addDays, daysBetween } from "@payroll/engine";
import { mulDiv, whole } from "./routing";

export interface Centre { id: string; minutesPerDay: number }
export type WorkDays = (iso: string) => boolean;
const ALL: WorkDays = () => true;

export interface LoadJob {
  orderId: string; wcId: string; minutes: number; start: string;
}
export interface LoadDay {
  date: string; load: number; capacity: number;
  /** Load over capacity, basis points; 0 on a day with no capacity. */
  pct: number;
}
export interface LoadIn {
  asOf: string; days: number; centres: readonly Centre[];
  jobs: readonly LoadJob[]; workDays?: WorkDays;
}

const capOf = (c: Centre, iso: string, w: WorkDays): number =>
  w(iso) ? whole(c.minutesPerDay, "minutesPerDay") : 0;

/**
 * Load by centre and day. Each job fills its centre from its start
 * day at the centre's daily capacity, earliest start first, spilling
 * on to later days; what does not fit inside the horizon is
 * `overload` (minutes), so a full shop shows rather than vanishes.
 */
export function capacityLoad(i: LoadIn): { centres: { id: string;
  days: LoadDay[] }[]; overload: Record<string, number> } {
  whole(i.days, "days");
  const w = i.workDays ?? ALL;
  const dates = Array.from({ length: i.days }, (_, k) => addDays(i.asOf, k));
  const overload: Record<string, number> = {};
  const out = i.centres.map((c) => {
    const cap = dates.map((d) => capOf(c, d, w));
    const used = dates.map(() => 0);
    const jobs = i.jobs.filter((j) => j.wcId === c.id)
      .sort((a, b) => a.start.localeCompare(b.start) ||
        a.orderId.localeCompare(b.orderId));
    let over = 0;
    for (const j of jobs) {
      let left = whole(j.minutes, "minutes");
      for (let k = Math.max(0, daysBetween(i.asOf, j.start));
        k < i.days && left > 0; k++) {
        const take = Math.min(left, cap[k]! - used[k]!);
        used[k]! += take;
        left -= take;
      }
      over += left;
    }
    overload[c.id] = over;
    return { id: c.id, days: dates.map((date, k): LoadDay => ({ date,
      load: used[k]!, capacity: cap[k]!,
      pct: cap[k] === 0 ? 0 : mulDiv(used[k]!, 10000, cap[k]!) })) };
  });
  return { centres: out, overload };
}

export interface SchedJob {
  orderId: string; seq: number; wcId: string; minutes: number; due: string;
}
export interface Placed {
  orderId: string; seq: number; wcId: string;
  startDay: string; endDay: string; late: boolean;
}

/**
 * A simple finite schedule. Orders go earliest due date first; inside
 * an order the steps run in sequence, each starting where the last one
 * ended (same day if that centre still has minutes left after it).
 * A centre's minutes per day are never exceeded; a long step spills.
 * `limitDays` stops a centre with no capacity from looping for ever.
 */
export function finiteSchedule(i: { asOf: string;
  centres: readonly Centre[]; jobs: readonly SchedJob[];
  workDays?: WorkDays; limitDays?: number }): Placed[] {
  const w = i.workDays ?? ALL;
  const limit = i.limitDays ?? 3650;
  const caps = new Map(i.centres.map((c) => [c.id, c]));
  const used = new Map<string, Map<number, number>>();
  const orders = new Map<string, SchedJob[]>();
  for (const j of i.jobs) {
    orders.set(j.orderId, [...(orders.get(j.orderId) ?? []), j]);
  }
  const ranked = [...orders.entries()].map(([id, js]) => ({ id,
    js: js.sort((a, b) => a.seq - b.seq),
    due: js.reduce((m, j) => j.due < m ? j.due : m, js[0]!.due) }))
    .sort((a, b) => a.due.localeCompare(b.due) || a.id.localeCompare(b.id));
  const out: Placed[] = [];
  for (const o of ranked) {
    let rd = 0;
    let rm = 0;
    for (const j of o.js) {
      const c = caps.get(j.wcId);
      if (c === undefined) {
        throw new EngineError("UNKNOWN_CENTRE", `no centre ${j.wcId}`,
          { wc: j.wcId });
      }
      const u = used.get(c.id) ?? new Map<number, number>();
      used.set(c.id, u);
      let left = whole(j.minutes, "minutes");
      let k = rd;
      let first = -1;
      let endOff = rm;
      while (left > 0) {
        if (k > limit) {
          throw new EngineError("NO_CAPACITY", "no room to schedule",
            { order: j.orderId });
        }
        const cap = capOf(c, addDays(i.asOf, k), w);
        const from = Math.max(u.get(k) ?? 0, k === rd ? rm : 0);
        const take = Math.min(left, cap - from);
        if (take > 0) {
          if (first < 0) first = k;
          u.set(k, from + take);
          endOff = from + take;
          left -= take;
          if (left === 0) break;
        }
        k++;
      }
      if (first < 0) { first = rd; k = rd; }
      out.push({ orderId: j.orderId, seq: j.seq, wcId: j.wcId,
        startDay: addDays(i.asOf, first), endDay: addDays(i.asOf, k),
        late: addDays(i.asOf, k) > j.due });
      rd = k;
      rm = j.minutes === 0 ? rm : endOff;
    }
  }
  return out;
}
