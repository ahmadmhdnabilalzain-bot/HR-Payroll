import type { DemoData } from "../../demo/data/types";
import { formatDate } from "../../i18n/format";
import type { Lang } from "../../i18n/types";
import type { PdfDoc, PdfSection, PdfSigner } from "../../pdf/types";
import { nameOf } from "./view";
import { pipStatus, type PipPlan } from "./state";
import { OUTCOME, pick, STATUS, SUPPORT, W } from "./words";

/**
 * The plan's letter as a PDF on the letterhead. It shows the plan's
 * summary only: the reason, support, goals, the review dates and whether
 * each was held, and the outcome with its sign-offs. The progress notes,
 * the employee's reply and the history stay on the screen.
 */
export function pipLetter(d: DemoData, p: PipPlan, lang: Lang): PdfDoc {
  const emp = d.employee(p.employeeId);
  const name = emp.name[lang];
  const sections: PdfSection[] = [
    { heading: pick(W.sectReason, lang), paragraphs: [p.reason] },
  ];
  if (p.support.length > 0) {
    sections.push({ heading: pick(W.sectSupport, lang), paragraphs:
      p.support.map((k) => pick(SUPPORT[k] ?? { en: k, ar: k }, lang)) });
  }
  if (p.goals.length > 0) {
    sections.push({ heading: pick(W.sectGoals, lang), table: {
      columns: [pick(W.goalTitle, lang), pick(W.goalMeasure, lang),
        pick(W.goalDue, lang)],
      rows: p.goals.map((g) => [g.title, g.measure,
        formatDate(g.due, lang)]) } });
  }
  sections.push({ heading: pick(W.sectReviews, lang), table: {
    columns: [pick(W.revDue, lang), pick(W.revHeld, lang)],
    rows: p.reviews.map((r) => [formatDate(r.due, lang),
      r.heldOn === null ? pick(W.revNotHeld, lang)
        : formatDate(r.heldOn, lang)]) } });
  if (p.outcome !== null) {
    sections.push({ heading: pick(W.sectOutcome, lang), kvs: [
      [pick(W.outcome, lang), pick(OUTCOME[p.outcome], lang)],
      [pick(W.outcomeNote, lang), p.outcomeNote]] });
  }
  const signers: PdfSigner[] = p.signoffs.map((x) => ({
    name: nameOf(d, x.by, lang),
    role: pick(x.step === "manager" ? W.signManager : W.signHr, lang),
    signedOn: formatDate(x.on, lang), stamp: true }));
  return {
    kind: "letter", title: pick(W.letterTitle, lang), subtitle: name,
    to: [name],
    meta: [[pick(W.employee, lang), name],
      [pick(W.pdfPosition, lang), emp.role[lang]],
      [pick(W.pdfStart, lang), formatDate(p.startOn, lang)],
      [pick(W.pdfStatus, lang), pick(STATUS[pipStatus(p)], lang)]],
    sections: [...sections, { paragraphs: [pick(W.pdfPlanNote, lang)] }],
    ...(signers.length > 0 ? { signers } : {}),
    lang, generatedOn: d.people.asOf,
  };
}
