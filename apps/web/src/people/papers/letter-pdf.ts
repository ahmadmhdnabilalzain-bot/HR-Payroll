import { formatMoney } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import type { LetterRow } from "./model";
import type { Papers } from "./usePapers";
import { LETTER_KIND } from "./words";

/**
 * A letter as the PDF hands it over: the same sentences as the page
 * (LetterPage), the signer with the company stamp once issued, and
 * the letter's own verification code (it resolves on the check page).
 */
export function letterPdf(p: Papers, l: LetterRow): PdfDoc {
  const company = p.data.companyName[p.lang];
  const e = p.data.people.person(l.employeeId);
  const name = p.nameOf(l.employeeId);
  const role = p.roleOf(l.employeeId);
  const joined = e === null ? "" : p.when(e.joinedOn);
  const body = l.kind === "salary-certificate" && l.monthlySalary !== null
    ? `This confirms that ${name}, ${role}, has worked for ${company} ` +
      `since ${joined}, on a monthly salary of ${formatMoney(
        l.monthlySalary, p.lang)}, as per contract. Issued at the ` +
      `employee's request for: ${l.purpose}.`
    : l.kind === "noc"
      ? `${company} has no objection to ${name}, ${role}. Purpose: ` +
        `${l.purpose}.`
      : `This confirms that ${name} worked for ${company} as ${role}, ` +
        `from ${joined}. Purpose: ${l.purpose}.`;
  const issued = l.status === "issued";
  const signer = l.step?.by ?? l.signerId;
  return {
    kind: "letter",
    title: LETTER_KIND[l.kind],
    reference: l.reference,
    to: [l.addressee],
    meta: [["Employee", `${name}${e === null ? "" : ` (${e.number})`}`]],
    sections: [{ paragraphs: [body, ...(issued ? [] : [
      `Draft. To be signed by ${p.nameOf(l.signerId)}, ` +
      `${p.roleOf(l.signerId)}.`])] }],
    ...(issued ? { signers: [{ name: p.nameOf(signer),
      role: p.roleOf(signer), signedOn: l.step?.on ?? l.requestedOn,
      stamp: true }] } : {}),
    verifyOf: { letterId: l.id, employeeId: l.employeeId },
  };
}
