import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import { STATE_WORD, progressWord, type Plan } from "./model";

/**
 * One starter's plan as a document: the letterhead PDF, the CSV and
 * the Excel file all read these rows. It holds names and dates only,
 * no pay, and says the list is the company's own.
 */
export function planDoc(p: Plan, today: string): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  return { kind: "report", title: `First weeks: ${p.hire.name}`,
    subtitle: `${p.hire.role}, starting ${d(p.hire.startOn)}`,
    meta: [["As at", d(today)], ["Progress", progressWord(p)]],
    sections: [
      { heading: "Steps", table: { columns: ["Step", "Who", "Due",
        "Status", "Done on"], rows: p.rows.map((r) => [r.step.title,
        r.ownerWord, d(r.dueOn), STATE_WORD[r.state],
        r.doneOn === null ? "" : d(r.doneOn)]) } },
      { heading: "About this list", paragraphs: [
        "This is the company's own checklist, with dates counted from " +
          "the start date. It does not say what any authority " +
          "requires. The PRO desk files anything that goes to an " +
          "authority."] }] };
}
