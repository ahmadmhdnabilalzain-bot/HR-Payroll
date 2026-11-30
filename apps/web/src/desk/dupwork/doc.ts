import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import type { Picture } from "./model";
import { MIN_SHARED } from "./model";

const STATE = { "to-look-at": "To look at", talk: "Talk booked",
  "not-dup": "Marked not a duplicate" } as const;

/**
 * The pairs of work items to look at. Titles and team labels only; no
 * person is named, and a pair is a question for two teams.
 */
export function dupDoc(p: Picture, label: string, today: string): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  return { kind: "report", landscape: true,
    title: "Duplicate-work radar: pairs to look at",
    subtitle: `As of ${d(today)}. Source: ${label}`,
    meta: [["Open items read", p.considered],
      ["Pairs", p.pairs.length], ["Setting (percent)", p.setting]],
    sections: [
      { heading: "Pairs", table: { columns: ["First team", "First title",
        "Second team", "Second title", "Shared words", "Overlap (%)",
        "State"], rows: p.pairs.map((x) => [x.a.team, x.a.title,
        x.b.team, x.b.title, x.score.shared.join(", "), x.score.pct,
        STATE[x.state]]) } },
      { heading: "About this list", paragraphs: [
        "Items are compared by their titles only (lower case, stop " +
          "words removed). A pair has at least " + String(MIN_SHARED) +
          " shared words and an overlap that reaches the setting your " +
          "company entered. These are questions for the two teams, " +
          "not findings."] }] };
}
