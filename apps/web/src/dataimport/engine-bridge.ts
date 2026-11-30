import { duplicateProblems, importRules, normalizeIban, renderFinding }
  from "@payroll/engine/importer";
import { cleanText, normaliseIban } from "./norm";
import { cellOf, type Mapping, type Table } from "./table";

/**
 * The extra check pass of the import engine (`@payroll/engine/importer`)
 * for a people file, behind the company policy `dataimport.extraChecks`
 * (off by default). It only reads the table: it never changes a row's
 * status, a count or what a commit writes, so with the policy off the
 * dry run is exactly today's. Findings are notes shown beside the
 * existing ones.
 *
 * New here (the existing import does not do it): an IBAN that passes
 * the check digits but has the wrong length for its country, and one
 * account written on two rows. A bank value is never put in a finding.
 * The reading of cells, dates and amounts stays with norm.ts: the
 * engine's CSV and field readers are not used (see the port note).
 */
export type ExtraCode = "IMPORT_IBAN_LENGTH" | "IMPORT_DUPLICATE_HIDDEN";

export interface ExtraFinding {
  /** 1-based among the data rows, as in the dry run. */
  row: number;
  code: ExtraCode;
  /** The field the finding is about (a name, never a value). */
  field: "iban";
  /** The first row of a duplicate, as text; empty otherwise. */
  first: string;
}

type Lang = "en" | "ar";

/** The findings of the extra pass, in row order. `on` is the demo day. */
export function extraPeopleFindings(table: Table, mapping: Mapping,
  on: string): ExtraFinding[] {
  const rules = importRules(on);
  const rows = table.rows.map((r) => ({ rowNo: r.row,
    iban: cleanText(cellOf(r.cells, mapping, "iban")) }));
  const out: ExtraFinding[] = [];
  for (const r of rows) {
    if (r.iban !== "" && normaliseIban(r.iban) !== null &&
      normalizeIban(r.iban, rules) === null) {
      out.push({ row: r.rowNo, code: "IMPORT_IBAN_LENGTH", field: "iban",
        first: "" });
    }
  }
  const dups = duplicateProblems(rows.map((r) => ({ rowNo: r.rowNo,
    data: r.iban })), (d) => normaliseIban(d), "iban", true);
  for (const d of dups) {
    out.push({ row: d.row, code: "IMPORT_DUPLICATE_HIDDEN", field: "iban",
      first: d.params["first"] ?? "" });
  }
  return out.sort((a, b) => a.row - b.row);
}

/** One finding in words; `label` is the field's name in the language. */
export function sayExtra(lang: Lang, f: ExtraFinding,
  label: string): string {
  return renderFinding(lang, f.code, { column: label, first: f.first });
}
