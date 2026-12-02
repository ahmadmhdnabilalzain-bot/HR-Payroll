import { formatMoney } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import type { LetterRow } from "./model";
import { dayText } from "../words";
import type { Papers } from "./usePapers";
import { LETTER_KIND } from "./words";

/**
 * A letter as the PDF hands it over: the same sentences as the page
 * (LetterPage), the signer with the company stamp once issued, and
 * the letter's own verification code (it resolves on the check page).
 * The file is always in English: the writer draws Latin text only
 * (pdf/arabic.ts), and the sentences are English on the page too.
 */
export function letterPdf(p: Pick<Papers, "data">, l: LetterRow): PdfDoc {
  const lang = "en";
  const nameOf = (id: string): string =>
    p.data.people.person(id)?.name[lang] ?? id;
  const roleOf = (id: string): string =>
    p.data.people.person(id)?.role[lang] ?? "";
  const company = p.data.companyName[lang];
  const e = p.data.people.person(l.employeeId);
  const name = nameOf(l.employeeId);
  const role = roleOf(l.employeeId);
  const joined = e === null ? "" : dayText(e.joinedOn, lang);
  const body = l.kind === "salary-certificate" && l.monthlySalary !== null
    ? `This confirms that ${name}, ${role}, has worked for ${company} ` +
      `since ${joined}, on a monthly salary of ${formatMoney(
        l.monthlySalary, lang)}, as per contract. Issued at the ` +
      `employee's request for: ${l.purpose}.`
    : l.kind === "noc"
      ? `${company} has no objection to ${name}, ${role}. Purpose: ` +
        `${l.purpose}.`
      : `This confirms that ${name} worked for ${company} as ${role}, ` +
        `from ${joined}. Purpose: ${l.purpose}.`;
  const issued = l.status === "issued";
  const signer = l.step?.by ?? l.signerId;
  // Until issued the file is a draft: its status line says where it is.
  const waiting = l.status === "signed"
    ? "Signed, not yet issued."
    : l.status === "for-signature"
      ? `Draft. To be signed by ${nameOf(l.signerId)}, ` +
        `${roleOf(l.signerId)}.`
      : "Draft. Not yet issued.";
  return {
    kind: "letter",
    title: LETTER_KIND[l.kind],
    ...(issued ? {} : { subtitle: "Draft, not issued" }),
    reference: l.reference,
    to: [l.addressee],
    meta: [["Employee", `${name}${e === null ? "" : ` (${e.number})`}`]],
    sections: [{ paragraphs: [body, ...(issued ? [] : [waiting])] }],
    ...(issued ? { signers: [{ name: nameOf(signer),
      role: roleOf(signer), signedOn: l.step?.on ?? l.requestedOn,
      stamp: true }] } : {}),
    verifyOf: { letterId: l.id, employeeId: l.employeeId },
  };
}
