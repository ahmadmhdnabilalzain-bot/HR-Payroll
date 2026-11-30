import { writeCsv, type ExportJournal } from "../export";
import { DYNAMICS } from "./dynamics";
import { ODOO } from "./odoo";
import { ORACLE } from "./oracle";
import { QUICKBOOKS } from "./quickbooks";
import { SAP } from "./sap";
import {
  buildConnectorFile,
  checkJournalText,
  type ConnectorFailure,
  type FileCheck,
} from "./table";
import { TALLY } from "./tally";
import { CONNECTOR_IDS, type ConnectorId, type JournalOpts, type Target }
  from "./types";
import { XERO } from "./xero";
import { ZOHO } from "./zoho";

export * from "./types";
export * from "./party";
export {
  buildConnectorFile,
  checkJournalText,
  filsOf,
  type ConnectorFailure,
  type ConnectorFile,
  type FileCheck,
  type FileProblem,
} from "./table";
export { parseDelimited } from "./csv";

export const TARGETS: Readonly<Record<ConnectorId, Target>> = {
  xero: XERO, quickbooks: QUICKBOOKS, zoho: ZOHO, tally: TALLY, sap: SAP,
  oracle: ORACLE, odoo: ODOO, dynamics: DYNAMICS,
};

export const targetOf = (id: ConnectorId): Target => TARGETS[id];

export const isConnectorId = (v: string): v is ConnectorId =>
  (CONNECTOR_IDS as readonly string[]).includes(v);

export interface ConnectorRun {
  ok: true;
  /** The file's text, as written (the caller adds the demo mark). */
  text: string;
  records: number;
  journals: number;
  debit: bigint;
  credit: bigint;
  /** The written text read back: it must equal the books' totals. */
  check: FileCheck;
}

/**
 * The whole journal run for one target: build, write, read back. The
 * file ties only when the text read back has the same record count, the
 * same debits and the same credits as the journals; otherwise it is
 * refused (`CONN_NOT_TIED`) and nothing is handed over.
 */
export function runJournalFile(id: ConnectorId,
  journals: readonly ExportJournal[], o: JournalOpts, bom: boolean)
  : ConnectorRun | ConnectorFailure {
  const t = targetOf(id);
  const built = buildConnectorFile(t, journals, o);
  if (!built.ok) return built;
  const text = writeCsv(built.table, { bom });
  const check = checkJournalText(t, text);
  if (!check.ok || check.records !== built.totals.records ||
    check.debit !== built.totals.debit ||
    check.credit !== built.totals.credit) {
    return { ok: false, code: "CONN_NOT_TIED" };
  }
  return { ok: true, text, records: built.totals.records,
    journals: built.totals.journals, debit: built.totals.debit,
    credit: built.totals.credit, check };
}
