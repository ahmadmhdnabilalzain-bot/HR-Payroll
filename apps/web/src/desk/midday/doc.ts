import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import type { Picture } from "./model";

const STEP: Record<string, string> = { "midday-break": "Break scheduled",
  "midday-moved": "Shift moved", "midday-none": "Outdoor work: none" };

/**
 * The evidence file: the company's own setting, the days at or over its
 * threshold, the outdoor-role shifts scheduled across the window on each,
 * and the step HR recorded. It is evidence of what was scheduled and
 * what was recorded; it claims no compliance and no authority accepts
 * anything because of it. It names people, so it is made only on a page
 * the office seats can open. No amounts.
 */
export function middayDoc(p: Picture, today: string): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  const x = p.setting;
  const open = p.days.filter((y) => y.step === null).length;
  return { kind: "report", landscape: true,
    title: "Midday-break evidence",
    subtitle: `Window ${d(x.from)} to ${d(x.to)}, read to ${d(today)}`,
    meta: [["Days at or over the threshold", p.days.length],
      ["Shifts across the window", p.shiftTotal],
      ["Days with no step recorded", open]],
    sections: [
      { heading: "The company's setting", table: {
        columns: ["Item", "Value", "Source"], rows: [
          ["Window", `${d(x.from)} to ${d(x.to)}`, x.demo ? "Demo setting"
            : "Set by your company"],
          ["Break hours", `${x.start} to ${x.end}`, x.demo ? "Demo setting"
            : "Set by your company"],
          ["Heat index at or above", x.heat, x.demo ? "Demo setting"
            : "Set by your company"],
          ["Roles counted as outdoor work", x.roles.join(", "),
            x.demo ? "Demo setting" : "Set by your company"]] } },
      { heading: "Days at or over the threshold", table: {
        columns: ["Day", "Heat index", "Shifts across the window",
          "Step recorded"], rows: p.days.map((y) => [d(y.day), y.heat,
          y.rosterRead ? y.shifts.length : "Roster not read",
          y.step === null ? "To record" : STEP[y.step.kind] ?? ""]) } },
      { heading: "Outdoor-role shifts across the window", table: {
        columns: ["Day", "Person", "Shift", "Hours", "Minutes inside"],
        rows: p.days.flatMap((y) => y.shifts.map((h) => [d(y.day), h.name,
          h.label, h.hours, h.inside])) } },
      { heading: "About this file", paragraphs: [
        "Heat readings come through the weather port" +
          (p.adapter.demo ? " (a demo adapter: sample data, not weather)"
            : "") + ". The window, hours and threshold are the company's " +
          "own settings. A shift counts when any part falls inside the " +
          "break hours. This file keeps evidence of what was scheduled " +
          "and what was recorded; it makes no claim that any rule is met."
        ] }] };
}
