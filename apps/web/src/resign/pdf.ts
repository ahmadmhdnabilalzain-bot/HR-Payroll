import type { DemoData } from "../demo/data/types";
import { createT } from "../i18n/t";
import type { PdfDoc, PdfSigner } from "../pdf/types";
import { letterLines } from "./letter";
import { dayLong, type Row, statusText } from "./model";

/**
 * The resignation as a letter on paper: the text as sent (the prepared
 * wording or the person's edit), the person's own line as the first
 * signature, and each step's signature as it is made. The company name
 * and letterhead are the tenant's, drawn by the PDF layout on the
 * file only. The file draws Latin text only (pdf/engine/encode.ts), so
 * it is written in English.
 */
export function resignationPdf(d: DemoData, r: Row): PdfDoc {
  const t = createT("en");
  const who = (id: string) => d.people.person(id);
  const last = r.chain[r.chain.length - 1];
  const to = last === undefined ? null : who(last.personId);
  const accepted = r.progress.phase === "accepted";
  const signers: PdfSigner[] = [
    { name: r.name, role: r.jobText, signedOn: r.sentOn },
    ...r.progress.signed.map((m, i) => ({ name: who(m.by)?.name.en ?? m.by,
      role: who(m.by)?.role.en ?? "", signedOn: m.on,
      stamp: accepted && i === r.progress.signed.length - 1 })),
  ];
  const waiting = r.progress.phase === "waiting"
    ? [statusText(d, r, t) + "."] : [];
  return {
    kind: "letter",
    title: t("resign.pdfTitle"),
    ...(accepted ? {} : { subtitle: t("resign.pdfNotYet") }),
    reference: r.reference,
    to: to === null ? [] : [to.name.en, to.role.en],
    meta: [[t("resign.pdfEmployee"), `${r.name} (${
      who(r.employeeId)?.number ?? ""})`],
    [t("resign.pdfDate"), dayLong(r.sentOn)],
    [t("resign.lastDay"), dayLong(r.lastDay)]],
    sections: [{ paragraphs: [...letterLines(r.letter ?? ""), ...waiting] }],
    signers,
    verifyOf: { letterId: r.id, employeeId: r.employeeId },
  };
}
