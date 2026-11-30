import { fils, splitNet, splitNetPercent, type Fils, type NetSplit }
  from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import { keepBase } from "../demo/sign-in";
import type { SelPaySlice, SelSplit } from "../selpay/state";

/**
 * Selective payments laid over the data (PAY-049), after the salary
 * holds (payfx/hold.ts). A split moves only the part held for later
 * out of the salary file: the file total falls and the held-out net
 * rises by exactly that part; the person stays in the file and the
 * pay run's net, gross and headcount do not change. Pure fils.
 *
 * Only a person who is in the file (an account, no whole hold) can be
 * split; a person without an account stays held as today, whatever a
 * split says. A split waits (no effect) until a second person signs
 * it off when the company's setting asks for two.
 */
export type SelSource = Pick<SelPaySlice, "selPay">;

/** The split in force against the net there is now, or null when it
 * no longer fits (the net moved to the amount or below, or nothing). */
export function splitOf(x: SelSplit, net: Fils): NetSplit | null {
  try {
    return x.basisPoints === null ? splitNet(net, x.nowFils)
      : splitNetPercent(net, x.basisPoints);
  } catch {
    return null;
  }
}

/** People whose split keeps part of their net out of the file now:
 * id to the part held for later. */
export function cutsOf(d: DemoData, s: SelSource): Map<string, Fils> {
  const out = new Map<string, Fils>();
  for (const x of s.selPay.splits) {
    if (x.status === "waiting") continue;
    const slip = d.people.payslip(x.employeeId);
    if (slip === null || slip.held !== null) continue;
    const sp = splitOf(x, slip.netFils);
    if (sp !== null) out.set(x.employeeId, sp.held);
  }
  return out;
}

export const heldTotal = (cuts: ReadonlyMap<string, Fils>): Fils =>
  fils([...cuts.values()].reduce((n, v) => n + v, 0n));

const cache = new WeakMap<DemoData, Map<string, DemoData>>();

/** The data with the splits laid over it; the same object when none. */
export function withSplits(d: DemoData, s: SelSource): DemoData {
  if (s.selPay.splits.length === 0) return d;
  const cuts = cutsOf(d, s);
  if (cuts.size === 0) return d;
  const key = [...cuts].map(([id, v]) => `${id}:${v}`).join("|");
  const byKey = cache.get(d) ?? new Map<string, DemoData>();
  cache.set(d, byKey);
  const hit = byKey.get(key);
  if (hit !== undefined) return hit;
  const moved = heldTotal(cuts);
  const view: DemoData = { ...d,
    headline: () => {
      const h = d.headline();
      return { ...h, sifTotalFils: fils(h.sifTotalFils - moved),
        heldNetFils: fils(h.heldNetFils + moved) };
    } };
  keepBase(view, d);
  byKey.set(key, view);
  return view;
}
