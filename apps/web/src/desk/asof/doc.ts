import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import type { Snapshot } from "./model";

export const NO_RULES = "No rules for this date";
export const NOT_PROJECTED = "Not projected for a coming date";

export const missingWord = (m: Snapshot["missing"]): string =>
  m === "future" ? NOT_PROJECTED : NO_RULES;

export const NOTE_PAY = "Pay uses each person's monthly basic on file " +
  "today. Earlier rates are not held, so a past date shows today's " +
  "rates for the people who were employed then.";

export const NOTE_ENGINE = "End-of-service and unused-leave figures come " +
  "from the engine's rules for a date that has happened, as computed " +
  "entitlements. Nothing is projected for a coming date.";

/** One date as a document: the PDF, CSV and Excel files read the same
 * rows. Amount cells are amounts, so Hide amounts and the IT rule mask
 * them in every file. */
export function snapshotDoc(x: Snapshot, today: string): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  return { kind: "report",
    title: `The company on ${d(x.date)}`,
    subtitle: x.direction === "past" ? "A past date"
      : x.direction === "future" ? "A coming date" : "Today",
    meta: [["Checked on", d(today)], ["People employed", x.headcount]],
    sections: [
      { heading: "Figures", kvs: [["People employed", x.headcount],
        ["Monthly basic pay, today's rates", { fils: x.basicBill }],
        ["End of service, computed entitlement", x.entitlement === null
          ? missingWord(x.missing) : { fils: x.entitlement }],
        ["Unused leave", x.leaveValue === null ? missingWord(x.missing)
          : { fils: x.leaveValue }]] },
      { heading: "By department", table: { columns: ["Department",
        "People"], rows: x.byDept.map((r) => [r.name, r.count]) } },
      ...(x.events.length === 0 ? [] : [{ heading: "Dated events to " +
        "come", table: { columns: ["Day", "What"], rows: x.events.map(
        (e) => [d(e.date), e.text]) } }]),
      { heading: "About these figures",
        paragraphs: [NOTE_PAY, NOTE_ENGINE] }] };
}
