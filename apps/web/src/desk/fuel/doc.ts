import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import { flagged, REASON_WORD, type Picture } from "./model";

const STATE = { "to-look-at": "To look at", fine: "Marked fine",
  asked: "Driver asked", clear: "" } as const;

/**
 * The month's fuel-card fills and what to look at. Amount cells are
 * amounts, so Hide amounts and the IT rule mask them in every file. A
 * flag is a question for the driver, never a finding about a person.
 */
export function fuelDoc(p: Picture, name: (id: string | null) => string,
  today: string): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  return { kind: "report", landscape: true,
    title: "Fuel card fills: what to look at",
    subtitle: `Month to ${d(today)}`,
    meta: [["Fills", p.fills.length], ["To look at", flagged(p).length]],
    sections: [
      { heading: "Fills", table: { columns: ["Day", "Car", "Driver",
        "Amount", "To look at", "State"], rows: p.fills.map((x) => [
        d(x.fill.on), x.carName, x.driverId === null ? "None on record"
          : name(x.driverId), { fils: x.amount }, x.reasons.map((r) =>
          REASON_WORD[r]).join("; "), STATE[x.state]]) } },
      { heading: "Detail against the statement lines", table: {
        columns: ["Car", "Detail adds up to", "Statement line", "Agree"],
        rows: p.tie.map((t) => [t.carName, { fils: t.detail },
          { fils: t.statement }, t.equal ? "Yes" : "No"]) } },
      { heading: "About this list", paragraphs: [
        "The fleet list holds one fuel-card line a month; the day lines " +
          "here are sample detail that adds up to it. A fill is shown " +
          "when no one held the car that day, the car was in the " +
          "workshop, or it is a second fill within two days of the " +
          "last. These are questions for the driver, not findings."] }] };
}
