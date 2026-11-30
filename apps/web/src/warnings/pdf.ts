import type { DemoData } from "../demo/data/types";
import { createT } from "../i18n/t";
import type { PdfDoc, PdfSigner } from "../pdf/types";
import { heldLetter, letterLines, ruleWord, rungWord } from "./letter";
import type { WarnCase } from "./state";

/**
 * The warning letter on paper. The client's letterhead and stamp are
 * the tenant's, drawn by the PDF layout on the file only. The file draws
 * Latin text only (pdf/engine/encode.ts), so the English text is
 * printed; the Arabic text is held on the case and read on screen. A
 * case not yet signed off prints as a draft. The file holds no pay
 * figure and no amount.
 */
export function warningPdf(d: DemoData, k: WarnCase): PdfDoc {
  const t = createT("en");
  const person = d.people.person(k.employeeId);
  const issued = k.status === "issued" || k.status === "revoked";
  const hr = d.people.person(d.people.personas().hrId);
  const signers: PdfSigner[] = !issued || hr === null ? []
    : [{ name: hr.name.en, role: hr.role.en,
      signedOn: k.issuedOn ?? k.bookedOn, stamp: true }];
  return {
    kind: "letter",
    title: t("warnings.pdfTitle", { rung: rungWord(k.rung, "en") }),
    ...(issued ? {} : { subtitle: t("warnings.pdfDraft") }),
    reference: k.reference,
    to: person === null ? [] : [person.name.en, person.role.en],
    meta: [[t("warnings.pdfEmployee"), `${person?.name.en ?? ""} (${
      person?.number ?? ""})`], [t("warnings.pdfRule"),
      ruleWord(k.ruleId, "en")]],
    sections: [{ paragraphs: letterLines(heldLetter(d, k, "en")) }],
    signers,
    verifyOf: { letterId: k.id, employeeId: k.employeeId },
  };
}
