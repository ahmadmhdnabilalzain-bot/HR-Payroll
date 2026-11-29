import type { PdfDoc } from "../pdf/types";
import { maskMoney } from "../ui/mask";
import { longDate } from "./facts";
import type { DocRecord } from "./types";

/**
 * The record sheet of a document as an official PDF on the letterhead
 * (apps/web/src/pdf): what the file is, whose, its numbers as the
 * viewer may see them and its versions. It does not carry the drawn
 * sample page, and says so. Hide amounts and the IT role mask money
 * inside the file (the engine does it through `withViewer`).
 */
export function recordPdf(r: DocRecord, o: { numberText: string;
  hideAmounts: boolean; opener: string }): PdfDoc {
  const cut = (t: string): string => o.hideAmounts ? maskMoney(t) : t;
  const rows: [string, string][] = [["Document", r.title],
    ["Holder", r.holderName],
    ...(r.numberMasked === null ? [] : [["Number", o.numberText] as
      [string, string]]),
    ...(r.issuedOn === null ? [] : [["Issued", longDate(r.issuedOn)] as
      [string, string]]),
    ...(r.expiresOn === null ? [] : [["Ends", longDate(r.expiresOn)] as
      [string, string]]),
    ["Source", r.source], ["File", r.fileName]];
  return {
    kind: "list",
    title: `Document record: ${r.title}`,
    subtitle: "Record sheet of a drawn sample file. Fictional data.",
    meta: [["Printed for", o.opener]],
    sections: [
      { heading: "The document", kvs: rows.map(([k, v]) =>
        [k, cut(v)] as [string, string]) },
      { heading: "Versions", table: { columns: ["Version", "File",
        "Added", "Note"], rows: r.versions.map((v) => [`v${v.version}`,
        v.fileName, v.on === null ? "Before the demo began"
          : longDate(v.on), v.note]) } },
      { paragraphs: ["The sample page is a drawn stand-in with made-up " +
        "data. It is not a scan and not an official document."] },
    ],
  };
}
