import { fils, type Fils, type NetSplit } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import { splitOf } from "../payfx/selpay";
import type { SelPaySlice, SelSplit } from "./state";

/** One person in the list: the net, the part now, the part later. */
export interface SelRow {
  employeeId: string;
  name: { en: string; ar: string };
  split: SelSplit;
  net: Fils;
  now: Fils;
  held: Fils;
  /** False when the split no longer fits the net (it is not applied). */
  fits: boolean;
  /** Carried into the next run (released) or waiting (no effect). */
  state: SelSplit["status"];
  sp: NetSplit | null;
}

/** The people HR can split now: in the file, no whole hold, no split. */
export function eligible(d: DemoData, s: SelPaySlice): string[] {
  const taken = new Set(s.selPay.splits.map((x) => x.employeeId));
  return d.people.people().map((p) => p.id).filter((id) => {
    const slip = d.people.payslip(id);
    return slip !== null && slip.held === null && slip.netFils > 1n &&
      !taken.has(id);
  });
}

/** Why a person cannot be split, in the page's words (a key), or null. */
export function whyNot(d: DemoData, id: string): "no-slip" | "held" | null {
  const slip = d.people.payslip(id);
  return slip === null ? "no-slip" : slip.held !== null ? "held" : null;
}

export function rowsOf(d: DemoData, s: SelPaySlice): SelRow[] {
  return s.selPay.splits.map((x): SelRow => {
    const slip = d.people.payslip(x.employeeId);
    const net = slip?.netFils ?? x.net;
    const sp = slip === null || slip.held !== null ? null
      : splitOf(x, net);
    return { employeeId: x.employeeId, name: d.employee(x.employeeId).name,
      split: x, net, now: sp?.now ?? net, held: sp?.held ?? fils(0n),
      fits: sp !== null, state: x.status, sp };
  });
}

const sum = (xs: readonly bigint[]): Fils =>
  fils(xs.reduce((n, v) => n + v, 0n));

/** Held for later in this month's file, and carried to the next. */
export function totalsOf(rows: readonly SelRow[]): { held: Fils;
  carried: Fils; waiting: Fils } {
  const by = (st: SelSplit["status"]): Fils => sum(rows.filter((r) =>
    r.fits && r.state === st).map((r) => r.held));
  return { held: sum(rows.filter((r) => r.fits && r.state !== "waiting")
    .map((r) => r.held)), carried: by("released"), waiting: by("waiting") };
}
