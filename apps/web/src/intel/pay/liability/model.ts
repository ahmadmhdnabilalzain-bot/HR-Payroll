import {
  FORECAST_ASSUMPTIONS,
  LIABILITY_BASIS,
  tickerCashFlow,
  tickerDaily,
  tickerEvents,
  tickerFigureStatus,
  tickerMonthEnds,
  tickerOn,
  TICKER_PLANNED_LEAVERS,
  tickerSourceStatuses,
  type DemoCompany,
  type TickerDay,
  type TickerEvent,
  type TickerMonth,
  type TickerPlannedLeaver,
  type TickerPoint,
  type TickerSource,
} from "@payroll/demo-data";
import type { IpEvent } from "../../../demo/intel-pay-state";
import type { IpSettings } from "../settings";

/**
 * The ticker as a screen reads it: one pure builder over the demo
 * company, the settings and the log, so the screen and the three files
 * show the same rows. Forecasts need a method: with none chosen the
 * builder returns today's computed entitlement only.
 */
export interface TickerView {
  today: string;
  day: TickerDay;
  series: TickerPoint[];
  flow: TickerMonth[];
  events: TickerEvent[];
  leavers: TickerPlannedLeaver[];
  sources: TickerSource[];
  gratuityStatus: string;
  leaveStatus: string;
  basis: string;
  assumptions: readonly string[];
  /** Why the forecast is blocked, or null. */
  blocked: string | null;
}

export const NO_METHOD = "No accrual method has been chosen. The forecast " +
  "and the earmark wait for it: pick one in the box above (or in the " +
  "settings). Today's figure is the computed entitlement only.";

export function leaversOf(log: readonly IpEvent[]): TickerPlannedLeaver[] {
  const added = log.flatMap((e) => e.kind === "leaver" ? [{
    employeeId: e.employeeId, lastDay: e.lastDay, reason: e.reason,
    enteredBy: e.by, enteredOn: e.on }] : []);
  return [...TICKER_PLANNED_LEAVERS, ...added];
}

const inTwelve = (from: string): string => tickerMonthEnds(from, 12).at(-1)!;

export function buildTicker(c: DemoCompany, today: string,
  s: IpSettings, log: readonly IpEvent[]): TickerView {
  const leavers = leaversOf(log);
  const method = s.accrualMethod;
  const supplied = s.actuarialFigure;
  const blocked = method === null ? NO_METHOD
    : method === "actuarial-supplied" && supplied === null
      ? "The actuarial figure has not been typed in yet." : null;
  const day = tickerOn(c, today, method, supplied);
  return { today, day,
    series: tickerDaily(c, today, method, supplied, leavers),
    flow: blocked === null
      ? tickerCashFlow(c, today, method, supplied, leavers, 12) : [],
    events: tickerEvents(c, today, inTwelve(today), leavers),
    leavers, sources: tickerSourceStatuses(today),
    gratuityStatus: tickerFigureStatus("gratuity"),
    leaveStatus: tickerFigureStatus("leave"),
    basis: LIABILITY_BASIS, assumptions: FORECAST_ASSUMPTIONS, blocked };
}
