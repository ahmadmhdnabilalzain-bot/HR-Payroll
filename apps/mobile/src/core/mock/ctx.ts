import { buildDemoCompany, type DemoCompany } from "@payroll/demo-data";
import type { Clock } from "../clock";
import type { ClockEventView, Decision, MyRequestView, RoleId }
  from "../views";
import { phoneRoles } from "./people";

/** A leave request made through the mock, with its day count. */
export interface ExtraLeave { view: MyRequestView; typeId: string;
  days: number }

/** Everything the mock changes after start-up; nothing else mutates. */
export interface MockState {
  events: Map<string, ClockEventView[]>;
  decisions: Map<string, Decision>;
  extraLeave: Map<string, ExtraLeave[]>;
}

export interface MockCtx {
  c: DemoCompany;
  /** Kept for later use; the mock never reads the time itself. */
  clock: Clock | null;
  state: MockState;
  /** The four phone people: employee id to seat. */
  roles: Map<string, RoleId>;
}

export function makeCtx(clock: Clock | null): MockCtx {
  const c = buildDemoCompany();
  return { c, clock, roles: phoneRoles(c), state: {
    events: new Map(), decisions: new Map(), extraLeave: new Map() } };
}
