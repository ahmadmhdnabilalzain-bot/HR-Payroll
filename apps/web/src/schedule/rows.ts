import type { DemoData } from "../demo/data/types";
import { loadRunSource } from "../demo/data/run-load";
import { runPhase } from "../demo/derive";
import type { DemoState } from "../demo/state";
import { BUILD, type Env, type ReportId } from "../reports/defs";
import { loadReportsSource } from "../reports/load";
import type { ReportsSource } from "../reports/types";
import { createT } from "../i18n/t";
import type { Cell } from "../lib/csv";
import { isSchedulable } from "./model";

/**
 * The rows of a report, worked out without drawing it: the same row
 * builders the report pages use (reports/defs.ts for the run reports,
 * reports/source.ts for the rest), so a run's row count is the count of
 * the report itself. English only: a run's file is the report's file.
 * Where to look: `tableOf(areaId, data, state)`; the page's own text
 * (notes, figures) is not part of a schedule's file.
 */
export interface Table {
  title: string;
  columns: string[];
  rows: Cell[][];
  /** Columns (by index) that hold pay figures. */
  money: number[];
}

const RUN: Readonly<Record<string, ReportId>> = {
  "reports.summary": "summary", "reports.departments": "departments",
  "reports.nationality": "nationality", "reports.documents": "documents",
  "reports.files": "files",
};

const PAY_COLS: Readonly<Record<string, number[]>> = {
  "reports.summary": [1, 2, 3], "reports.departments": [2],
  "reports.files": [3], "reports.trend": [3, 4], "reports.variance": [2],
  "reports.overtime": [3],
};

async function runTable(areaId: string, id: ReportId, data: DemoData,
  state: DemoState): Promise<Table> {
  const source = await loadRunSource();
  const t = createT("en");
  const env: Env = { d: source.at(state.ibans), data, lang: "en", t,
    approved: runPhase(data, state) === "file" };
  const table = BUILD[id](env);
  return { title: areaId, columns: table.columns.map((c) => c.label),
    rows: table.rows, money: PAY_COLS[areaId] ?? [] };
}

function sourceTable(areaId: string, src: ReportsSource): Table {
  const money = PAY_COLS[areaId] ?? [];
  const out = (columns: string[], rows: Cell[][]): Table =>
    ({ title: areaId, columns, rows, money });
  const months = src.months;
  switch (areaId) {
    case "reports.trend": return out(["Month", "State", "People",
      "Gross", "Net"], months.map((x) => [x.label,
      x.paid ? "Paid" : "Waiting for sign-off", x.headcount,
      { fils: x.gross }, { fils: x.net }]));
    case "reports.overtime": return out(["Month", "People", "Minutes",
      "Cost"], months.map((x) => [x.label, x.overtimePeople,
      x.overtimeMinutes, { fils: x.overtimeAmount }]));
    case "reports.variance": {
      const at = months.length - 1;
      const v = src.variance(months[at]!.month, months[at - 1]!.month);
      return out(["Cause", "Who", "Amount"], v.drivers.map((d) =>
        [d.label, d.people.join(", "), { fils: d.amount, signed: true }]));
    }
    case "reports.headcount": return out(["Department", "1 January",
      "Joined", "Left", "Now"], src.departments.map((d) =>
      [d.name, d.start, d.joined, d.departed, d.now]));
    case "reports.leave": return out(["Person", "Department",
      "Annual left", "Annual taken", "Sick", "Unpaid", "Waiting"],
    src.leave.map((x) => [x.name, x.department, x.annualLeft,
      x.annualTaken, x.sickDays, x.unpaidDays, x.waitingDays]));
    case "reports.audit": return out(["What happened", "Detail", "Who",
      "When", "Area"], src.audit.map((r) => [r.action, r.summary, r.who,
      r.when, r.area]));
    default:
      throw new Error(`Scheduled reports: no row builder for "${areaId}"`);
  }
}

/** The report's table, or an error naming the report with no builder. */
export async function tableOf(areaId: string, data: DemoData,
  state: DemoState): Promise<Table> {
  if (!isSchedulable(areaId)) {
    throw new Error(`Scheduled reports: "${areaId}" cannot be scheduled`);
  }
  const run = RUN[areaId];
  if (run !== undefined) return runTable(areaId, run, data, state);
  return sourceTable(areaId, await loadReportsSource());
}
