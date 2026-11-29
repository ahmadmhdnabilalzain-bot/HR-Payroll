import type { PdfDoc } from "../pdf/types";
import { dayText, fmtValue, pctText } from "./fmt";
import type { Cycle, Kr, OkrView } from "./model";
import { LEVEL_WORD, WORD } from "./parts";
import { slipped, unfinished } from "./draft";
import { inCycle } from "./select";

/**
 * The OKR documents as data, one builder for the PDF, the CSV and the
 * Excel file (DownloadDoc reads the same PdfDoc), so the files and the
 * screen show the same figures. Built from the viewer's visible view,
 * so a file never holds more than the screen may show. Money values are
 * text like "AED 215,000,000": the PDF engine, the CSV and the Excel
 * writer all mask them while amounts are hidden or for IT.
 */

type Name = (id: string) => string;

const row = (v: OkrView, k: Kr, name: Name): (string | number)[] => {
  const o = v.obj(k.objectiveId)!;
  return [LEVEL_WORD[o.level], o.title, k.title, name(k.ownerId),
    fmtValue(k.unit, k.start), fmtValue(k.unit, k.target),
    fmtValue(k.unit, k.current), pctText(k.progress), WORD[k.status]];
};

const COLUMNS = ["Level", "Objective", "Key result", "Owner", "Start",
  "Target", "Now", "Progress", "State"];

/** Every visible objective and key result of a cycle. */
export function reportDoc(v: OkrView, cycle: Cycle, name: Name): PdfDoc {
  const objs = inCycle(v, cycle.id);
  const krs = objs.flatMap((o) => o.krs);
  const risky = krs.filter((k) => k.status === "at-risk");
  return { kind: "report", landscape: true,
    title: "Objectives and key results", subtitle: cycle.label,
    meta: [["Cycle", `${cycle.label} (${cycle.state})`],
      ["As at", dayText(v.asOf)], ["Objectives", objs.length],
      ["Key results", krs.length], ["At risk", risky.length]],
    sections: [
      { heading: "Key results", table: { columns: COLUMNS,
        align: ["start", "start", "start", "start", "end", "end", "end",
          "end", "start"],
        rows: krs.map((k) => row(v, k, name)) } },
      ...(risky.length === 0 ? [] : [{ heading: "At risk",
        table: { columns: ["Key result", "Owner", "Why"],
          rows: risky.map((k) => [k.title, name(k.ownerId),
            k.reasonTexts.join(" ")]) } }])] };
}

/** The quarterly review: summary, decisions, what did not finish. */
export function reviewDoc(v: OkrView, cycle: Cycle, name: Name,
  review: { summary: string; decisions: string[]; byId: string;
    on: string } | null, role: string): PdfDoc {
  const left = unfinished(v, cycle.id);
  const slips = slipped(v, cycle.id);
  return { kind: "report", title: "Quarterly review of objectives",
    subtitle: cycle.label,
    meta: [["Cycle", `${cycle.label} (${cycle.state})`],
      ["Saved by", review === null ? "Not saved yet"
        : `${name(review.byId)} on ${dayText(review.on)}`]],
    sections: [
      { heading: "Summary", paragraphs: [review?.summary ??
        "No summary has been saved."] },
      { heading: "Decisions", paragraphs: review === null ||
        review.decisions.length === 0 ? ["No decision recorded."]
        : review.decisions },
      { heading: "Slipped", table: { columns: ["Key result", "Owner",
        "State", "Progress"], rows: slips.map((k) => [k.title,
        name(k.ownerId), WORD[k.status], pctText(k.progress)]) } },
      { heading: "Not finished", table: { columns: ["Key result", "Owner",
        "Now", "Target"], rows: left.map((k) => [k.title, name(k.ownerId),
        fmtValue(k.unit, k.current), fmtValue(k.unit, k.target)]) } }],
    ...(review === null ? {} : { signers: [{ name: name(review.byId),
      role, signedOn: review.on }] }) };
}
