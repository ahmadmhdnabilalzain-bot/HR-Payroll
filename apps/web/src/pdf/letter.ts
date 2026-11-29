import { maySeePay } from "../asks/model";
import type { LetterDoc } from "../asks/parts";
import type { DemoData } from "../demo/data/types";
import type { Role } from "../demo/state";
import { formatDate, formatMoney } from "../i18n/format";
import type { PdfDoc, PdfSigner } from "./types";

/**
 * A request catalogue letter (the page's LetterDoc) as an official
 * PDF: the same sentences the page draws, the requester's record in
 * the placeholders, the signer block and company stamp once every step
 * is signed off, and the letter's own verification code.
 *
 * Pay is written only where the role may see it (the person it is
 * about, HR, the GM); anyone else gets "not shown to you", like the
 * page. "Hide amounts" and the IT role mask the rest inside the file
 * (the engine does it, through <DownloadPdf> or usePdfDoc).
 */
export function letterDocPdf(data: DemoData, role: Role, d: LetterDoc,
  o: { code?: string | null } = {}): PdfDoc {
  const r = data.signing.record(d.employeeId);
  const values = data.signing.values(r, { ...(d.choices.purpose ===
    undefined ? {} : { purpose: d.choices.purpose }),
  addressee: d.addressee }, d.on);
  const pay = maySeePay(data, role, d.employeeId);
  const salary = !d.showsPay ? "" : pay ? formatMoney(r.monthlySalary, "en")
    : "not shown to you";
  const paragraphs = data.signing.paragraphs(d.body).map((para) =>
    para.map((seg) => seg.kind === "text" ? seg.text
      : seg.key === "salary" ? salary : values[seg.key]).join(""));
  const done = !d.draft && d.chain.length > 0 &&
    d.chain.every((c) => d.signed.some((m) => m.order === c.order));
  const signers: PdfSigner[] = d.signed.map((m, i) => ({ name: m.name,
    role: m.title, signedOn: m.on,
    stamp: done && i === d.signed.length - 1 }));
  const waiting = d.chain.filter((c) => !d.signed.some((m) =>
    m.order === c.order)).map((c) => `${d.draft ? "To be signed by" :
    "Waiting for"} ${c.name}, ${c.title}.`);
  return {
    kind: "letter",
    title: d.name,
    ...(d.draft ? { subtitle: "Preview. Not an issued letter." } : {}),
    ...(d.reference === undefined ? {}
      : { reference: d.reference.split(" · ")[0]! }),
    to: [d.addressee],
    meta: [["Employee", `${r.name} (${r.number})`],
      ["Date", formatDate(d.on, "en")]],
    sections: [{ paragraphs: [...paragraphs, ...waiting] }],
    ...(signers.length === 0 ? {} : { signers }),
    ...(o.code == null ? {} : { verification: o.code }),
  };
}
