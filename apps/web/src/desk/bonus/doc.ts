import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import { RULE_WORD, type Branch } from "./model";

const STATE = { draft: "A draft", sent: "Waiting for sign-off",
  signed: "Signed off", declined: "Declined" } as const;

/**
 * A bonus draft as a document: the rule, the pool, each person's share
 * and the department totals. Amount cells are amounts, so Hide amounts
 * and the IT rule mask them in every file. A draft pays nothing and
 * posts nothing; a signed-off split is only what finance loads.
 */
export function branchDoc(b: Branch, name: (id: string) => string,
  today: string): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  return { kind: "report", landscape: true,
    title: `Bonus pool draft: ${b.name}`,
    subtitle: `${STATE[b.state]}. As at ${d(today)}`,
    meta: [["Rule", RULE_WORD[b.rule]], ["People", b.shares.length],
      ["Pool", { fils: b.pool }], ["Probation in the split",
        b.probation ? "Yes" : "No"],
      ...(b.makerId === "" ? [] : [["Saved by", name(b.makerId)] as
        [string, string]])],
    sections: [
      { heading: "By department", table: { columns: ["Department",
        "People", "Total"], rows: b.byDept.map((x) => [x.department,
        x.people, { fils: x.total }]), total: ["All", b.shares.length,
        { fils: b.pool }] } },
      { heading: "By person", table: { columns: ["Person", "Department",
        "Share"], rows: b.shares.map((x) => [x.name, x.department,
        { fils: x.amount }]) } },
      { heading: "About this draft", paragraphs: [
        "The pool is the figure the finance team entered, or the figure " +
          "typed into this draft. The split is the rule applied to the " +
          "staff list. A draft changes no pay and posts nothing. A " +
          "signed-off draft is the split finance may load; the General " +
          "manager signs it off, never the person who saved it."] }] };
}
