import type { PdfDoc } from "../pdf";
import { dayText } from "../people/words";
import { attached, missing, type ProPackage } from "./model";

/**
 * The case summary as a PDF (the PdfDoc engine, read only): what the PRO
 * needs to start. It is built from the package, so it holds no pay,
 * bank account or full ID number, and no quotation figure.
 */
export function caseDoc(pkg: ProPackage, proName: string): PdfDoc {
  const day = (iso: string): string => dayText(iso, "en");
  const person = pkg.person;
  return {
    kind: "report",
    title: `${pkg.requestType}: ${pkg.holder}`,
    subtitle: `Case ${pkg.ref} for ${proName}`,
    reference: pkg.ref,
    meta: [["Urgency", pkg.urgencyWord], ["Needed by", day(pkg.deadline)]],
    sections: [
      { heading: "The paper", kvs: [["Paper", pkg.paper.kind],
        ["Number", pkg.paper.number],
        ["Issued", day(pkg.paper.issuedOn)],
        ["Ends", `${day(pkg.paper.expiresOn)}, ${pkg.paper.when}`]] },
      ...(person === null ? [{ heading: "The company", kvs: [
        ["Holder", pkg.holder] as [string, string],
        ["Sponsor", pkg.sponsor] as [string, string]] }]
        : [{ heading: "The employee", kvs: [
          ["Name", person.name], ["Staff number", person.staffNumber],
          ["Nationality", person.nationality],
          ["Job title", person.jobTitle],
          ["Passport number", person.passportNumber],
          ["Sponsor", person.sponsor],
          ["Contact", person.contact]] as [string, string][] }]),
      { heading: "Documents",
        table: { columns: ["Document", "State"], rows: [
          ...attached(pkg).map((x) => [x.label, "On file"]),
          ...missing(pkg).map((x) => [x.label, "Still to come"])] } },
      ...(pkg.note.trim() === "" ? []
        : [{ heading: "Note from HR", paragraphs: [pkg.note.trim()] }]),
    ],
  };
}
