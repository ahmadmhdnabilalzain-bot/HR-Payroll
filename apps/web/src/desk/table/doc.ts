import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import { tenureOf, type Built } from "./model";

export const COLUMNS = ["Name", "Staff number", "Department", "Role",
  "Status", "Joined", "Years with the company"];

const STATUS: Record<string, string> = { active: "Active",
  probation: "On probation", left: "Left", joining: "Joining" };

/** The rows the screen draws; the PDF, CSV and Excel read the same. */
export const rowsOf = (b: Built, asOf: string): (string | number)[][] =>
  b.people.map((p) => [p.name.en, p.number, p.department.en, p.role.en,
    STATUS[p.status] ?? p.status, formatDate(p.joinedOn, "en"),
    tenureOf(p, asOf)]);

/** The table as a document, with the filters it used written down. */
export function tableDoc(b: Built, question: string, asOf: string): PdfDoc {
  return { kind: "report", landscape: true, title: "Staff table",
    subtitle: `As at ${formatDate(asOf, "en")}`,
    meta: [["People", b.people.length], ["Filters", b.filters.length]],
    sections: [
      { heading: "Filters used", paragraphs: [b.filters.length === 0
        ? "None." : b.filters.join("; ")] },
      { heading: "People", table: { columns: COLUMNS,
        rows: rowsOf(b, asOf) } },
      { heading: "About this table", paragraphs: [
        `Built from the words: ${question.trim() || "none"}. It reads ` +
          "names, departments, roles, status and dates from the staff " +
          "list, and no pay. Check the filters above against what you " +
          "meant."] }] };
}
