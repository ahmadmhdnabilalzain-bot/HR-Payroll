import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import type { Picture } from "./model";

/**
 * The team counts and the meetings to consider moving. Cost cells are
 * amounts, so Hide amounts masks them in every file; no person is
 * named and no blocks are listed.
 */
export function focusDoc(p: Picture, cost: boolean, today: string,
  lang: "en" | "ar"): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  const head = ["Team", "People", "Meetings held", "Meeting hours",
    ...(cost ? ["Estimated cost"] : []), "Meetings cutting focus",
    "Focus minutes cut"];
  return { kind: "report", landscape: true,
    title: "Calendar focus: meetings that cut across focus time",
    subtitle: `Next 14 days from ${d(today)}`,
    meta: [["Meetings", p.events.length],
      ["Cutting focus time", p.proposals.length]],
    sections: [
      { heading: "By team", table: { columns: head, rows: p.teams.map(
        (t) => [t.name[lang === "ar" ? "ar" : "en"], t.people, t.held,
          (t.heldMinutes / 60).toFixed(1),
          ...(cost ? [t.cost === null ? "Not computed"
            : { fils: t.cost }] : []), t.cutMeetings,
          t.cutMinutes]) } },
      { heading: "Meetings to consider moving", table: {
        columns: ["Day", "From", "To", "Attendees with focus time",
          "Minutes cut"],
        rows: p.proposals.map((x) => [d(x.event.date), x.event.start,
          x.event.end, x.cuts.length, x.minutes]) } },
      { heading: "About this list", paragraphs: [
        "Read from the company calendar (when, how long and who only) " +
          "and the focus blocks people set for themselves. A meeting " +
          "is listed when it overlaps a block. Each is a suggestion to " +
          "the organiser to consider moving it, never a decline. Teams " +
          "of fewer than three people are added together. Cost, where " +
          "shown, is an estimate from grade-band rates."] }] };
}
