import { useDemo, type DemoState } from "../demo/state";
import type { DemoData } from "../demo/data/types";
import { personFor } from "../demo/time-off";
import { mayActInLedger, type LedgerDraftEvent, type LedgerStep }
  from "./state";

/**
 * What the Expense accounts screen needs from the demo: who is
 * looking, today's date, and a way to add one step to the ledger's log.
 * It needs no payroll chunk, so the screen never suspends.
 */
export interface MapEnv {
  d: DemoData;
  s: DemoState;
  me: string;
  today: string;
  /** A seat of the ledger (mayActInLedger): may book or ask a change. */
  canAct: boolean;
  /** The General manager decides what another person asked. */
  canDecide: boolean;
  log(step: LedgerStep): void;
}

export function useMapEnv(): MapEnv {
  const { data: d, state: s, dispatch } = useDemo();
  const me = personFor(d, s.role);
  const today = d.payCalendar().asOf;
  return { d, s, me, today,
    canAct: mayActInLedger(s),
    canDecide: s.role === "gm" && !s.readOnly,
    log: (step) => dispatch({ type: "ledger-log", event: { ...step,
      by: me, on: today } as LedgerDraftEvent }) };
}
