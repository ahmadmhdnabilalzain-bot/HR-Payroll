import {
  commissionPlan,
  holdBackAll,
  salesLines,
  type DemoCompany,
  type HoldBackInput,
  type HoldBackView,
} from "@payroll/demo-data";
import { fils, type Fils } from "@payroll/engine";
import type { IpEvent } from "../../../demo/intel-pay-state";
import type { IpSettings } from "../settings";

/**
 * The hold-back overlay as the screens read it: the rule from the
 * settings, the client payments, releases and cancellations from the
 * log. A later entry for a line replaces an earlier one; an undo takes
 * its entry off. With no rule, every figure is the statement's own.
 */
export function holdInputOf(s: IpSettings, log: readonly IpEvent[])
  : HoldBackInput {
  const paid: Record<string, string> = {};
  const cancelled: Record<string, string> = {};
  const released = new Set<string>();
  for (const e of log) {
    if (e.kind === "hb-paid") paid[e.lineId] = e.paidOn;
    if (e.kind === "hb-cancel") cancelled[e.lineId] = e.cancelledOn;
    if (e.kind === "hb-release") released.add(e.lineId);
  }
  return { bps: s.holdBack?.bps ?? 0, paid, released, cancelled };
}

export interface HoldTotals { held: Fils; released: Fils; payableNow: Fils;
  payable: Fils; ready: Fils }

export function totalsOf(v: readonly HoldBackView[]): HoldTotals {
  const sum = (f: (x: HoldBackView) => bigint): Fils =>
    fils(v.reduce((n, x) => n + f(x), 0n));
  return { held: sum((x) => x.held), released: sum((x) => x.released),
    payableNow: sum((x) => x.payableNow), payable: sum((x) => x.payable),
    ready: sum((x) => x.lines.filter((l) => l.state === "ready")
      .reduce((n, l) => n + l.heldShare, 0n)) };
}

export function buildHold(c: DemoCompany, s: IpSettings,
  log: readonly IpEvent[]) {
  const input = holdInputOf(s, log);
  const views = holdBackAll(c, input);
  return { input, views, totals: totalsOf(views),
    names: new Map(commissionPlan(c).statements.map((x) =>
      [x.employeeId, x.name])), lines: salesLines(c) };
}

export const STATE_WORD: Record<string, string> = { held: "Held",
  ready: "Ready to release", released: "Released",
  cancelled: "Cancelled" };
