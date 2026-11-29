import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import type { DeskCtx } from "../ctx";
import { stepWord, type Job } from "./model";

/**
 * The run sheet: the paper originals a courier or the office hand
 * carries, where each goes, and a column for the receiver's name and
 * the day. Names and letter titles only; the letters' contents never
 * appear here. The PDF, CSV and Excel files read the same rows.
 */
export function runSheetDoc(c: DeskCtx, jobs: readonly Job[]): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  return { kind: "list", landscape: true,
    title: "Paper run sheet", subtitle: `Prepared ${d(c.asOf)}`,
    meta: [["Items", jobs.length]],
    sections: [
      { heading: "Originals to hand over", table: {
        columns: ["Item", "Person", "Goes to", "Signed by", "Due",
          "How", "Received by (name, day)"],
        rows: jobs.map((j) => [j.title, c.name(j.employeeId),
          j.destination, j.signer, d(j.dueOn), j.by === "hand"
            ? "By hand" : "Courier", ""]) } },
      { heading: "About this sheet", paragraphs: [
        "Each item has been printed, signed in ink and stamped. Keep a " +
          "copy of the receiver's name and the day against each line."] }] };
}

/** The queue as one document: every job, where it stands. */
export function queueDoc(c: DeskCtx, jobs: readonly Job[]): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  return { kind: "list", landscape: true,
    title: "Paper letters queue", subtitle: `As at ${d(c.asOf)}`,
    meta: [["Items", jobs.length]],
    sections: [{ heading: "Queue", table: {
      columns: ["Item", "Person", "Goes to", "Signed by", "Due",
        "Step done", "Next step"],
      rows: jobs.map((j) => [j.title, c.name(j.employeeId),
        j.destination, j.signer, d(j.dueOn), j.done.length === 0 ? ""
          : stepWord(j.done.at(-1)!.step), j.next === null ? "Delivered"
          : stepWord(j.next)]) } }] };
}
