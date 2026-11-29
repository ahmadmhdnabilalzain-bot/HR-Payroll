import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import {
  OUTCOME_WORD,
  STATE_WORD,
  totalOnHold,
  type Placement,
} from "./model";

/**
 * The placements as one document: the letterhead PDF, the CSV and the
 * Excel file read the same rows. Fee cells are amounts, so Hide amounts
 * and the IT rule mask them in every file. Terms are the agreements'
 * own; this list states no rule of law.
 */
export function placementsDoc(list: readonly Placement[], today: string)
  : PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  return { kind: "report", landscape: true,
    title: "Agency placements and guarantees",
    subtitle: `As at ${d(today)}`,
    meta: [["Placements", list.length], ["Fee on hold",
      { fils: totalOnHold(list) }]],
    sections: [
      { heading: "Placements", table: { columns: ["Agency", "Person",
        "Role", "Started", "Guarantee ends", "State", "Fee", "Outcome"],
      rows: list.map((p) => [p.agency, p.name, p.role, d(p.startOn),
        d(p.guaranteeEnds), STATE_WORD[p.state], { fils: p.fee },
        p.outcome === null ? (p.held ? "Fee held" : "")
          : OUTCOME_WORD[p.outcome]]) } },
      { heading: "About this list", paragraphs: [
        "The guarantee is the number of days written in each agency's " +
          "signed agreement, counted from the start date. A person who " +
          "leaves inside it holds the agency's fee as a proposal until " +
          "a credit note or a replacement is recorded. Finance releases " +
          "or withholds payment; this list changes no payment."] }] };
}
