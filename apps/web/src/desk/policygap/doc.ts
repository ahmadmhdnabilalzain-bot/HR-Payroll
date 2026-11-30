import type { PdfDoc } from "../../pdf/types";
import { formatDate } from "../../i18n/format";
import type { Picture } from "./model";
import { linesOf } from "./parts";
import { sayIn } from "./words";

const STATE = { "to-review": "To review", reviewed: "Reviewed",
  task: "Task booked", none: "" } as const;

/**
 * The comparisons as a report: the written policy line, where it is
 * set, what the records show and the difference. No amount, no name:
 * a record is shown by its reference. A difference is a prompt to
 * review, never a finding and never a legal conclusion.
 */
export function gapDoc(p: Picture, today: string): PdfDoc {
  const say = sayIn("en");
  return { kind: "report", landscape: true,
    title: say("page.title"),
    subtitle: `As of ${formatDate(today, "en")}`,
    meta: [["Comparisons", p.gaps.length],
      ["With a difference", p.gaps.filter((g) => g.differences > 0)
        .length], ["To review", p.toReview]],
    sections: [
      { heading: say("list.label"), table: {
        columns: ["Comparison", "Written policy", "Set in",
          "In the records", "Difference", "State"],
        rows: p.gaps.map((g) => {
          const l = linesOf(say, g);
          return [l.name, l.policy, l.where,
            g.n === 0 ? say("row.none") : l.practice, l.diff,
            g.differences === 0 ? "" : STATE[g.review]];
        }) } },
      { heading: say("nb.title"), paragraphs: ["overtime", "carry",
        "hours"].map((k) => say(`nb.${k}`)) },
      { heading: "About this list", paragraphs: [say("basis")] }] };
}
