import { useMemo } from "react";
import type { ClientAccount, ClientMap } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { useLedger, type LedgerApi } from "../ledger/sources";
import { chartOf, mapOf, type GexDraftEvent, type GexEvent,
  type GexStep } from "./model";

export interface GexApi extends LedgerApi {
  /** The export log and the change requests, oldest first. */
  gex: readonly GexEvent[];
  /** The client's chart in force, and our account to theirs. */
  chart: ClientAccount[];
  map: ClientMap;
  /** HR asks for a change; the General manager signs it off. */
  canAsk: boolean;
  /** Adds one step to the export log (who and when are filled in). */
  add(step: GexStep): void;
}

/** The ledger plus the export log, for the signed-in person. */
export function useGex(): GexApi {
  const api = useLedger();
  const { dispatch } = useDemo();
  const gex = api.s.gexLog;
  const chart = useMemo(() => chartOf(gex), [gex]);
  const map = useMemo(() => mapOf(gex), [gex]);
  return { ...api, gex, chart, map,
    canAsk: api.s.role === "hr" && api.canAct,
    add: (step) => dispatch({ type: "gex-log",
      event: { ...step, by: api.me, on: api.today } as GexDraftEvent }) };
}
