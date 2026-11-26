import type { ParallelRun } from "@payroll/contract";
import { csvLine } from "../import/findings-csv";

const HEADER = ["employee", "line", "theirs", "ours", "diff", "cause",
  "certainty", "explanation"];

/**
 * Pure: one row per compared line and one per employee not compared,
 * with the formula guard; the first row after the header repeats the
 * counts and the statement.
 */
export function parallelCsv(r: ParallelRun): string {
  const m = r.measured;
  const lines = [csvLine(HEADER), csvLine(["(all)", "measured", "", "",
    "", "", "", `${m.matched} of ${m.compared} compared employees ` +
    `matched; ${m.notCompared} not compared. ${r.statement}`])];
  for (const e of r.employees) {
    if (e.notCompared !== null) {
      lines.push(csvLine([e.employeeNumber, "", "", "", "",
        "not-compared", "", e.notCompared.reason]));
      continue;
    }
    for (const l of e.lines) {
      lines.push(csvLine([e.employeeNumber, l.line, l.theirs, l.ours,
        l.diff, l.cause, l.certainty, l.explanation]));
    }
  }
  return `${lines.join("\r\n")}\r\n`;
}
