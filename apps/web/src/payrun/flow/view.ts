import { runApprovalId } from "../../demo/derive";
import type { DemoData } from "../../demo/data/types";
import { seatHolders } from "../../demo/seats";
import type { DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { CHAINS, complete, nextStep, type Seat, type Signs } from "./chain";
import {
  checkOf,
  runSigns,
  seatOfSession,
  type EffectiveCheck,
  type RunFlow,
} from "./model";
import { decisionTime, demoClockIso, nowMs } from "../model";

/**
 * The pay run's chain read from the demo's state and data, with no
 * screen (so Home, the navigation counts and the tests read the same
 * answer). The seeded story: the run is prepared by HR and checked by
 * the person who holds the Finance officer seat, and waits at the
 * General Manager. Taking the Finance step back, or a company without a
 * Finance seat, is handled below.
 */

/** Who the signed-in person is: the persona, or the seat holder. */
export const meOf = (d: DemoData, s: Pick<DemoState, "role" | "meId">)
  : string => s.meId ?? personFor(d, s.role);

/** The person who holds the Finance officer seat, or "". */
export function financeHolder(d: DemoData): string {
  return Object.entries(seatHolders(d)).find(([, g]) =>
    g.includes("finance_officer"))?.[0] ?? "";
}

/** A moment on the demo's own clock (the run's day, from 09:42). */
export const stampNow = (d: DemoData): string =>
  demoClockIso(nowMs(), d.payCalendar().asOf, "09:30");

export interface RunView {
  flow: RunFlow;
  run: string;
  chain: RunFlow["chain"];
  seats: readonly Seat[];
  maker: string;
  checker: string;
  /** The Finance seat holder, "" when the company has none. */
  holder: string;
  check: EffectiveCheck | null;
  signs: Signs;
  me: string;
  seat: Seat | null;
  /** The General Manager has signed the run off. */
  signedOff: boolean;
  /** The step waiting now (index into `seats`), or null. */
  next: number | null;
  /** True when the chain needs Finance and it has not checked yet. */
  financeWaiting: boolean;
}

export function runView(d: DemoData, s: DemoState): RunView {
  const flow = s.runFlow;
  const run = runApprovalId(d) ?? "";
  const people = d.runPeople();
  const rp = d.runPeople();
  // The Finance step is seeded from data (demo-data run-seed.ts); a
  // roster without that person falls back to the seat's holder.
  const holder = d.people.person(rp.financeId) !== null ? rp.financeId
    : financeHolder(d);
  const asOf = d.payCalendar().asOf;
  const seed = { by: holder, on: `${asOf}T${rp.financeAt}:00+04:00` };
  const at = decisionTime(run);
  const final = s.decided[run] === "approve"
    ? { by: people.checkerId, on: at === null ? asOf
      : demoClockIso(at, asOf, "09:30") } : null;
  const signs = runSigns(flow, { by: people.makerId,
    on: `${asOf}T${rp.makerAt}:00+04:00` }, seed, final);
  const seats = CHAINS[flow.chain];
  const next = nextStep(signs);
  const needsFinance = seats.includes("finance");
  const c = checkOf(flow, seed);
  return { flow, run, chain: flow.chain, seats, maker: people.makerId,
    checker: people.checkerId, holder, check: c, signs,
    me: meOf(d, s), seat: seatOfSession(s),
    signedOff: final !== null, next,
    financeWaiting: needsFinance && (c === null ||
      c.verdict !== "checked") };
}

/** The GM may sign only when the whole chain before the last is done. */
export const readyForFinal = (v: RunView): boolean =>
  !v.financeWaiting && !v.signedOff &&
  complete(v.signs.slice(0, -1) as Signs);
