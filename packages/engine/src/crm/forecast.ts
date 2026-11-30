import { daysBetween } from "./dates";
import { divRound, mulDiv, percentBp, toSafe } from "./money";

export { percentBp };

type Kind = "open" | "won" | "lost";
interface StageIn {
  id: string;
  probability: number;
  kind: Kind;
}
interface OppIn {
  id: string;
  stage: string;
  value: number;
}

export interface ForecastRow {
  id: string;
  stage: string;
  value: number;
  probability: number;
  weighted: number;
}

export interface ForecastStage {
  stage: string;
  count: number;
  value: number;
  probability: number;
  weighted: number;
}

export interface Forecast {
  byStage: ForecastStage[];
  openCount: number;
  openValue: number;
  weighted: number;
  wonCount: number;
  wonValue: number;
  lostCount: number;
}

/**
 * One row per opportunity: weighted = round-half-up(value * probability /
 * 100). Won and lost weigh 0; an unknown stage counts as open at 0%.
 */
export function forecastRows(
  opps: readonly OppIn[],
  stages: readonly StageIn[],
): ForecastRow[] {
  return opps.map((o) => {
    const s = stages.find((x) => x.id === o.stage);
    const probability = s === undefined ? 0 : s.probability;
    const open = s === undefined || s.kind === "open";
    return {
      id: o.id,
      stage: o.stage,
      value: o.value,
      probability,
      weighted: open ? mulDiv(o.value, probability, 100) : 0,
    };
  });
}

/**
 * Pipeline forecast by stage (every defined stage in order, then any
 * unknown stage seen). Weighted is the sum of per-opportunity roundings.
 */
export function forecast(
  opps: readonly OppIn[],
  stages: readonly StageIn[],
): Forecast {
  const rows = forecastRows(opps, stages);
  const order: ForecastStage[] = stages.map((s) => ({
    stage: s.id,
    count: 0,
    value: 0,
    probability: s.probability,
    weighted: 0,
  }));
  const f: Forecast = {
    byStage: order,
    openCount: 0,
    openValue: 0,
    weighted: 0,
    wonCount: 0,
    wonValue: 0,
    lostCount: 0,
  };
  for (const r of rows) {
    let b = order.find((x) => x.stage === r.stage);
    if (b === undefined) {
      b = { stage: r.stage, count: 0, value: 0, probability: 0, weighted: 0 };
      order.push(b);
    }
    b.count += 1;
    b.value = toSafe(BigInt(b.value) + BigInt(r.value));
    b.weighted = toSafe(BigInt(b.weighted) + BigInt(r.weighted));
    const kind = stages.find((x) => x.id === r.stage)?.kind ?? "open";
    if (kind === "won") {
      f.wonCount += 1;
      f.wonValue = toSafe(BigInt(f.wonValue) + BigInt(r.value));
    } else if (kind === "lost") {
      f.lostCount += 1;
    } else {
      f.openCount += 1;
      f.openValue = toSafe(BigInt(f.openValue) + BigInt(r.value));
      f.weighted = toSafe(BigInt(f.weighted) + BigInt(r.weighted));
    }
  }
  return f;
}

/** Won, lost and open counts; rate = won / closed in basis points. */
export function winRate(
  opps: readonly { stage: string; closedOn: string | null }[],
  stages: readonly { id: string; kind: Kind }[],
  from?: string,
  to?: string,
): {
  won: number;
  lost: number;
  open: number;
  closed: number;
  rateBp: number | null;
} {
  let won = 0;
  let lost = 0;
  let open = 0;
  for (const o of opps) {
    const kind = stages.find((s) => s.id === o.stage)?.kind ?? "open";
    if (kind === "open") {
      open += 1;
      continue;
    }
    const day = o.closedOn;
    if (day === null) continue;
    if (from !== undefined && day < from) continue;
    if (to !== undefined && day > to) continue;
    if (kind === "won") won += 1;
    else lost += 1;
  }
  const closed = won + lost;
  return { won, lost, open, closed, rateBp: percentBp(won, closed) };
}

/** Mean days from opening to close over won opportunities, rounded. */
export function cycleDays(
  opps: readonly { on: string; closedOn: string | null; stage: string }[],
  stages: readonly { id: string; kind: Kind }[],
): number | null {
  let sum = 0n;
  let n = 0;
  for (const o of opps) {
    const kind = stages.find((s) => s.id === o.stage)?.kind;
    if (kind !== "won" || o.closedOn === null) continue;
    sum += BigInt(daysBetween(o.on, o.closedOn));
    n += 1;
  }
  return n === 0 ? null : toSafe(divRound(sum, BigInt(n)));
}

/** Counts of leads by state and by source. */
export function leadsFunnel(
  leads: readonly { state: string; source: string }[],
): {
  total: number;
  byState: Record<string, number>;
  bySource: Record<string, number>;
} {
  const byState: Record<string, number> = {};
  const bySource: Record<string, number> = {};
  for (const l of leads) {
    byState[l.state] = (byState[l.state] ?? 0) + 1;
    bySource[l.source] = (bySource[l.source] ?? 0) + 1;
  }
  return { total: leads.length, byState, bySource };
}

/** Open, done, overdue and due-today activities, and counts by kind. */
export function activityStats(
  acts: readonly {
    owner: string;
    kind: string;
    due: string | null;
    doneOn: string | null;
  }[],
  today: string,
): {
  open: number;
  done: number;
  overdue: number;
  dueToday: number;
  byKind: Record<string, number>;
} {
  const s = {
    open: 0,
    done: 0,
    overdue: 0,
    dueToday: 0,
    byKind: {} as Record<string, number>,
  };
  for (const a of acts) {
    s.byKind[a.kind] = (s.byKind[a.kind] ?? 0) + 1;
    if (a.doneOn !== null) {
      s.done += 1;
      continue;
    }
    s.open += 1;
    if (a.due === null) continue;
    if (a.due < today) s.overdue += 1;
    else if (a.due === today) s.dueToday += 1;
  }
  return s;
}
