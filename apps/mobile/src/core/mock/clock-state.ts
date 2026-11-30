import { AS_OF } from "@payroll/demo-data";
import {
  mayDo, nextKinds, phaseOf, workedMinutes,
} from "@payroll/time-client/clock";
import { ApiError } from "../api";
import type { ClockEventView, ClockKind, TodayView } from "../views";
import type { MockCtx } from "./ctx";
import { roleOf } from "./people";

const eventsOf = (ctx: MockCtx, id: string): ClockEventView[] =>
  ctx.state.events.get(id) ?? [];

/** An open day counts up to its last event: the caller owns "now". */
export function todayOf(ctx: MockCtx, id: string): TodayView {
  roleOf(ctx, id);
  const events = eventsOf(ctx, id);
  const phase = phaseOf(events);
  const last = events[events.length - 1];
  return { date: AS_OF, phase, events: events.map((e) => ({ ...e })),
    next: [...nextKinds(phase)],
    workedMinutes: workedMinutes(events, last?.minute ?? 0) };
}

function checkMinute(minute: number, last: ClockEventView | undefined)
  : void {
  if (!Number.isInteger(minute) || minute < 0 || minute > 1439) {
    throw new ApiError("INVALID", `minute ${minute}`);
  }
  if (last !== undefined && minute < last.minute) {
    throw new ApiError("INVALID", `minute ${minute} is before the last`);
  }
}

/** Records one punch if the time-client rules allow it. */
export function punchOf(ctx: MockCtx, id: string, kind: ClockKind,
  minute: number): TodayView {
  roleOf(ctx, id);
  const events = eventsOf(ctx, id);
  const phase = phaseOf(events);
  if (!mayDo(phase, kind)) {
    throw new ApiError("INVALID", `${kind} is not allowed when ${phase}`);
  }
  checkMinute(minute, events[events.length - 1]);
  ctx.state.events.set(id, [...events, { kind, minute }]);
  return todayOf(ctx, id);
}
