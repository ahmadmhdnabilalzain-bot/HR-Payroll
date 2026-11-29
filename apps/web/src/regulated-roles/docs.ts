import type { DemoData } from "../demo/data/types";
import type { PdfCell, PdfDoc } from "../pdf";
import { tenantConfig } from "../tenant/tenant";
import {
  holderName,
  ROLES_BASIS,
  STATE_WORD,
  stateNote,
  type RoleRow,
} from "./source";
import type { RoleSignoff } from "./state";

/**
 * The register as a PDF document, one line per listed role. The same
 * document feeds "Download PDF" and the CSV and Excel files beside it.
 * It lists the fact of a record, never its contents.
 */
export function registerDoc(d: DemoData, rows: readonly RoleRow[],
  signed: Readonly<Record<string, RoleSignoff>>): PdfDoc {
  return { kind: "list", landscape: true, title: "Regulated roles",
    subtitle: `${tenantConfig().identity.name}, as of ` +
      d.payCalendar().asOf,
    sections: [{ table: {
      columns: ["Role", "Holder", "Reference", "Recorded on", "Ends on",
        "Status", "Sign-off"],
      rows: rows.map((r): PdfCell[] => [r.label, holderName(d, r),
        r.record?.reference ?? "", r.record?.recordedOn ?? "",
        r.record?.expiresOn ?? "",
        `${STATE_WORD[r.state]}. ${stateNote(r)}`,
        signed[r.roleId] === undefined ? "Not signed off"
          : `Signed off ${signed[r.roleId]?.on ?? ""}`]) } },
    { heading: "What this lists", paragraphs: [ROLES_BASIS,
      "A sign-off means the record is complete as entered. It says " +
      "nothing about the person and does not check the record."] }] };
}

/** One role's record as a PDF document. */
export function roleDoc(d: DemoData, r: RoleRow, s: RoleSignoff |
  undefined): PdfDoc {
  return { kind: "statement", title: `Role record, ${r.label}`,
    subtitle: tenantConfig().identity.name,
    sections: [{ kvs: [["Role", r.label], ["Holder", holderName(d, r)],
      ["Reference", r.record?.reference ?? ""],
      ["Recorded on", r.record?.recordedOn ?? ""],
      ["Ends on", r.record?.expiresOn ?? ""],
      ["Status", `${STATE_WORD[r.state]}. ${stateNote(r)}`],
      ["Sign-off", s === undefined ? "Not signed off"
        : `Complete as entered, ${s.on}`]] },
    { heading: "What this lists", paragraphs: [ROLES_BASIS] }] };
}
