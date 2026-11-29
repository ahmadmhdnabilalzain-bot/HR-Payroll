import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import type { DayCell } from "./model";

const coverWord = (x: DayCell): string => x.masked
  ? "Hidden: team under five" : x.team === 0 ? "No team"
    : x.thin ? "Thin" : "Fine";

const notesOf = (x: DayCell): string => [...x.warnings.map((w) => w.words),
  ...(x.own === null ? [] : [`Your leave (${x.own})`]), ...x.names]
  .join("; ");

/** The coverage check as a document: one row a day. Names appear only
 * when the viewer was shown them (`names` is empty otherwise). */
export function coverageDoc(days: readonly DayCell[], who: string,
  today: string): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  const first = days[0]?.date ?? today;
  const last = days.at(-1)?.date ?? today;
  return { kind: "report", title: `Team cover, ${d(first)} to ${d(last)}`,
    subtitle: `Checked for ${who} on ${d(today)}`,
    sections: [
      { heading: "Day by day", table: { columns: ["Day", "Team", "Away",
        "Asked, not decided", "Cover", "Notes"], rows: days.map((x) => [
        d(x.date), x.masked ? "" : x.team, x.masked ? "" : x.away,
        x.masked ? "" : x.asked, coverWord(x), notesOf(x)]) } },
      { heading: "About this check", paragraphs: [
        "Cover is thin when fewer than half of the team are in. Calendar " +
          "notes are the dates the company entered. This check does not " +
          "decide a request; the approver does."] }] };
}
