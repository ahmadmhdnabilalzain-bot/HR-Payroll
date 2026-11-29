import type { PdfDoc } from "../../src/pdf/types";

/**
 * Fixed documents for the letterhead tests: a report, a wide table over
 * several pages (so the running head is drawn) and a letter with a
 * signed, stamped block. Plain data, no clock.
 */
const rows = Array.from({ length: 70 }, (_, i): (string | number)[] =>
  [`Row ${i + 1}`, i + 1, `Note ${i + 1}`]);

export const DOCS: Record<string, PdfDoc> = {
  report: { kind: "report", title: "Check", generatedOn: "2026-10-27",
    sections: [{ heading: "One", paragraphs: ["Plain text."],
      kvs: [["Headcount", 12]] }] },
  table: { kind: "list", title: "Long list", landscape: true,
    generatedOn: "2026-10-27",
    sections: [{ table: { columns: ["Name", "Count", "Note"], rows } }] },
  letter: { kind: "letter", title: "Letter", generatedOn: "2026-10-27",
    to: ["To whom it may concern"],
    sections: [{ paragraphs: ["This is a sample letter."] }],
    signers: [{ name: "A Signer", role: "Manager", signedOn: "2026-10-27",
      stamp: true }] },
};
