import type { PdfDoc } from "../../pdf/types";
import type { EsignRow } from "./model";

/**
 * The signed document as a PDF: the text exactly as it was signed
 * (the lines the fingerprint is worked out from), the record of each
 * signature, and the signers with the company stamp on the last.
 */
export function esignPdf(row: EsignRow, fingerprint: string): PdfDoc {
  const marks = row.progress.lines.flatMap((l) =>
    l.mark === null ? [] : [{ l, m: l.mark }]);
  const signed = marks.filter((x) => x.m.verdict === "signed");
  return {
    kind: "letter",
    title: row.doc.title,
    subtitle: `${row.progress.word}. About ${row.doc.subjectName}.`,
    sections: [
      { paragraphs: row.doc.lines },
      { heading: "Signature record", table: { columns: ["Order", "Signer",
        "Signs as", "Outcome", "When", "Method", "Reference"],
      rows: row.progress.lines.map((l) => [l.signer.order,
        `${l.signer.name}, ${l.signer.role}`, l.signer.signsAs,
        l.mark === null ? "Not yet" : l.mark.verdict === "signed" ? "Signed"
          : "Declined", l.mark === null ? "" : `${l.mark.on.display}, ${
          l.mark.time}`, l.mark?.method ?? "", l.mark?.ref ?? ""]) },
      paragraphs: [`Document fingerprint (SHA-256): ${fingerprint}`] },
    ],
    signers: signed.map((x, i) => ({ name: x.m.name, role: x.m.role,
      signedOn: x.m.on.iso, stamp: i === signed.length - 1 })),
  };
}
