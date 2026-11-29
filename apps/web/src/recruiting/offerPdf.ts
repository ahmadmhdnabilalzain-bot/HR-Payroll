import type { PdfDoc } from "../pdf";
import type { DemoData } from "../demo/data/types";
import { letterLines, type OfferView } from "./offers";

/**
 * The offer letter as a document for the shared PDF generator (and, by
 * the same rows, the CSV and Excel files). Prepared in the app: the
 * letter says it has not been sent, and a draft says it is not signed
 * off yet.
 */
export function offerPdf(d: DemoData, o: OfferView): PdfDoc {
  const lines = letterLines(d, o);
  const body = lines.slice(lines.indexOf(`Dear ${o.candidateName},`) + 1)
    .filter((x) => x !== "");
  const signed = o.marks.filter((m) => m.verdict === "signed");
  return { kind: "letter", title: `Offer of employment ${o.number}`,
    reference: o.number, to: [o.candidateName],
    ...(o.state === "signing" ? { subtitle: "Draft. Not signed off yet." }
      : {}),
    sections: [{ paragraphs: body }],
    signers: o.chain.steps.slice(0, o.signed).map((c, i) => ({
      name: c.name, role: c.roleText, signedOn: signed[i]?.on ??
        o.preparedOn })) };
}
