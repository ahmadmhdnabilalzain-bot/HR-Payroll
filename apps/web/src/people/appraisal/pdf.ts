import type { PdfDoc, PdfSection } from "../../pdf";
import type { DemoData } from "../../demo/data/types";
import { shortDay } from "../team/common";
import type { Visibility } from "./access";
import type { ReviewView } from "./model";
import { ratingWords } from "./pieces";
import { candidates } from "./progress";

/** The person's own competency ratings, averaged and rounded. */
export function selfAverage(r: ReviewView): number | null {
  const v = Object.values(r.selfForm.ratings);
  return v.length === 0 ? null
    : Math.round(v.reduce((a, b) => a + b, 0) / v.length);
}

/**
 * The official "Appraisal summary" for one person, as a letterhead PDF.
 * It reads the same visibility as the screen (access.ts): the person
 * gets it once results are shared, HR and the General manager at any
 * time, and the manager's private notes are never in it.
 */
export function summaryDoc(d: DemoData, r: ReviewView, vis: Visibility)
  : PdfDoc {
  const sections: PdfSection[] = [];
  const shown = vis.final ? r.finalRating : null;
  sections.push({ heading: "Result", kvs: [
    ["Rating", vis.final ? ratingWords(shown) : "Not shared yet"],
    ["Self rating", ratingWords(r.final?.selfRating ?? selfAverage(r))],
    ["Status", r.cycle.stage === "shared" ? "Result shared" : "In progress"],
  ] });
  sections.push({ heading: "Competencies", table: {
    columns: vis.manager ? ["Competency", "Self", "Manager"]
      : ["Competency", "Self"],
    rows: r.template.competencies.map((c) => {
      const mine = ratingWords(r.selfForm.ratings[c.id]);
      return vis.manager ? [c.title, mine,
        ratingWords(r.managerForm.ratings[c.id])] : [c.title, mine];
    }) } });
  if (r.goals.length > 0) {
    sections.push({ heading: "Goals and KPIs", table: {
      columns: ["Goal", "Reached", "Status"],
      rows: r.goals.map((g) => [g.title, `${g.progressPct}%`,
        g.status === "done" ? "Done" : g.status === "on-track"
          ? "On track" : "At risk"]) } });
  }
  if (r.selfForm.achievements !== "") {
    sections.push({ heading: "Achievements, in their words",
      paragraphs: r.selfForm.achievements.split("\n") });
  }
  if (vis.manager && r.managerForm.comment !== "") {
    sections.push({ heading: `Comment from ${r.managerName}`,
      paragraphs: [r.managerForm.comment] });
  }
  if (r.final !== null && vis.manager) {
    sections.push({ heading: "Comment from the review",
      paragraphs: [r.final.comment] });
  }
  if (vis.moves) {
    const list = candidates(d, r.cycle, [r]);
    if (list.length > 0) {
      sections.push({ heading: "Proposals for HR (not decisions)",
        table: { columns: ["Proposal", "Basis", "Monthly, indicative"],
          rows: list.map((c) => [c.proposal.title, c.proposal.basis,
            c.proposal.indicative === null ? "None"
              : { fils: c.proposal.indicative }]) } });
    }
  }
  if (r.ack !== null && vis.final) {
    sections.push({ heading: "Acknowledgement", kvs: [
      ["Answer", r.ack.kind === "ack" ? "Acknowledged"
        : "Does not agree; sent to HR"], ["On", shortDay(r.ack.on)]] });
  }
  const gm = d.people.person(d.people.personas().gmId);
  return { kind: "report", title: "Appraisal summary",
    subtitle: `${r.name}, ${r.cycle.spec.name}`,
    meta: [["Employee", r.name], ["Position", r.title],
      ["Grade", r.gradeCode], ["Reviewer", r.managerName]],
    sections,
    ...(r.cycle.stage === "shared" && gm !== null ? { signers: [
      { name: gm.name.en, role: gm.role.en, stamp: true,
        signedOn: r.cycle.sharedOn ?? d.people.asOf }] } : {}) };
}
