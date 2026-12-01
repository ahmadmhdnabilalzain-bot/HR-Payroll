import { useMemo } from "react";
import type { ClientMap, ExportJournal } from "@payroll/engine";
import { exportJournalsOf } from "../gexport/feed";
import { mapOf } from "../gexport/model";
import { useLedger, type LedgerApi } from "../ledger/sources";
import type { ConnDraftEvent, ConnEvent, ConnStep } from "./model";
import { useDemo } from "../demo/state";

export interface ConnApi extends LedgerApi {
  conn: readonly ConnEvent[];
  /** The client's mapping of Setup, Accounting (read, never changed). */
  client: ClientMap;
  /** The posted journals as the formatter takes them. */
  journals: readonly ExportJournal[];
  /** HR and the General manager may set a row or run; a read-only seat
   * may not. */
  mayAct: boolean;
  add(step: ConnStep): void;
  /** Sends a journal file to the demo outbox and logs it. */
  send(step: ConnStep): void;
  /** The connectors switch. Off: the page is the base page. */
  on: boolean;
}

/** The ledger plus the connector log, for the signed-in person. */
export const useConnOn = (): boolean => useDemo().state.finOn.connectors;

export function useConn(): ConnApi {
  const api = useLedger();
  const { dispatch, state } = useDemo();
  const conn = api.s.connLog;
  const client = useMemo(() => mapOf(api.s.gexLog), [api.s.gexLog]);
  const journals = useMemo(() => exportJournalsOf(api.ledger),
    [api.ledger]);
  return { ...api, conn, client, journals, on: state.finOn.connectors,
    mayAct: (api.s.role === "hr" || api.s.role === "gm") && !api.s.readOnly,
    add: (step) => dispatch({ type: "conn-log",
      event: { ...step, by: api.me, on: api.today } as ConnDraftEvent }),
    send: (step) => dispatch({ type: "conn-send",
      event: { ...step, by: api.me, on: api.today } as ConnDraftEvent }) };
}
