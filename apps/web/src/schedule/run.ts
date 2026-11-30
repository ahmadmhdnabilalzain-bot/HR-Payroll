import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { csvOfSheets, sheetsFor } from "../lib/exportData";
import { buildPdf } from "../pdf/make";
import { reportPdf } from "../pdf/report";
import { amountsHidden } from "../ui/mask";
import { areaOf, areaTitle, runLog } from "./derive";
import { minutesOf, timeOf } from "./dates";
import { carriesPay, type RunEntry, type Schedule } from "./model";
import { rowsToSheet } from "./sheet";
import { DAY_START } from "./model";
import { tableOf } from "./rows";

/**
 * "Run now (demo)": builds a run of one schedule from the report's own
 * row builders (rows.ts), so the row count is the report's. The file is
 * made the way a download is (lib/exportData.ts): while amounts are
 * hidden every pay figure is the mask, in the CSV and the PDF alike. The
 * size is the size of that file. Nothing is sent: the caller logs the
 * run and the recipients' inbox notes come from the log (notes.ts).
 */
export type NewRun = Omit<RunEntry, "id">;

/** The next free minute of the demo day after 09:00 (the demo clock). */
export function manualTime(d: DemoData, st: DemoState): string {
  const today = d.people.asOf;
  const n = runLog(d, st).filter((r) => r.manual &&
    r.at.startsWith(today)).length;
  return `${today}T${timeOf(minutesOf(DAY_START) + n)}`;
}

const failed = (s: Schedule, at: string, reason: string, areaId: string)
  : NewRun => ({ scheduleId: s.id, name: s.name, areaId, at,
  outcome: "failed", reason, recipients: s.recipients, format: s.format,
  rows: 0, bytes: 0, manual: true, masked: false });

export async function buildRun(d: DemoData, st: DemoState, s: Schedule)
  : Promise<NewRun> {
  const at = manualTime(d, st);
  const areaId = areaOf(d, st, s.source);
  if (areaId === null) {
    return failed(s, at, "The saved view is no longer there.", "");
  }
  const table = await tableOf(areaId, d, st);
  const masked = amountsHidden(st) && carriesPay(areaId);
  const sheet = rowsToSheet(areaTitle(areaId, "en"), table);
  const sheets = sheetsFor([sheet], { hideAmounts: st.hideAmounts,
    role: st.role });
  const shown = sheets[0] ?? sheet;
  const bytes = s.format === "csv"
    ? new TextEncoder().encode(csvOfSheets(sheets)).length
    : (await buildPdf(reportPdf({ title: shown.title ?? shown.name,
      columns: shown.header.map((label) => ({ label })),
      rows: shown.rows.map((r) => [...r]) }))).size;
  return { scheduleId: s.id, name: s.name, areaId, at, outcome: "queued",
    reason: "", recipients: s.recipients, format: s.format,
    rows: table.rows.length, bytes, manual: true, masked };
}
