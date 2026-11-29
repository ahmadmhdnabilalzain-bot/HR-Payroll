import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import { hm, summaryWords, type Week } from "./model";

const STATE: Record<string, string> = { present: "Worked",
  leave: "On leave", "absent-unpaid": "Absent, unpaid", none: "" };

/**
 * One person's week: the time they clocked and the tasks due, day by
 * day. The PDF, CSV and Excel files read the same rows as the page.
 * No pay, no ranking, and nothing about anyone else.
 */
export function weekDoc(w: Week, name: string, today: string): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  const end = w.days[6]!.date;
  return { kind: "report", landscape: true,
    title: `Week of ${d(w.monday)}: ${name}`,
    subtitle: `${d(w.monday)} to ${d(end)}. As at ${d(today)}`,
    meta: [["Clocked", hm(w.minutes)], ["Tasks due", w.tasks.length],
      ["Done", w.done], ["Open", w.open]],
    sections: [
      { heading: "Days", table: { columns: ["Day", "Date", "Arrival logged",
        "Departure logged", "Time", "Note"], rows: w.days.map((x) => [x.name,
        d(x.date), x.in ?? "", x.out ?? "", x.minutes > 0
          ? hm(x.minutes) : "", [STATE[x.state] ?? "", x.off]
          .filter((y) => y !== "").join(". ")]) } },
      { heading: "Tasks due this week", table: { columns: ["Task", "Due",
        "State"], rows: w.tasks.map((t) => [t.title, d(t.dueDate),
        t.phase === "done" ? "Done" : t.phase === "overdue" ? "Late"
          : "Open"]) } },
      { heading: "In a sentence", paragraphs: [summaryWords(w)] },
      { heading: "About this page", paragraphs: [
        "Made from the time clocked and the tasks given in the app. It " +
          "is the person's own week, sent by them. It ranks no one and " +
          "says nothing about how well the work was done."] }] };
}
