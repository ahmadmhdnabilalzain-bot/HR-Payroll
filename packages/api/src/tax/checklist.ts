import type { VatChecklistItem, VatReturn } from "@payroll/contract";

const item = (id: string, text: string, done: boolean | null)
  : VatChecklistItem => ({ id, text, done });

/**
 * Pure: the manual-upload checklist. `done` is null where the product
 * cannot tell; nothing here is sent anywhere.
 */
export function uploadChecklist(ret: VatReturn, dueRuleStatus: string)
  : VatChecklistItem[] {
  const codes = ret.problems.map((p) => p.code);
  const disclosure = ret.warnings.filter((w) =>
    w.code === "VOLUNTARY_DISCLOSURE_MAY_BE_NEEDED");
  const negative = ret.box14 !== null && ret.box14.startsWith("-");
  return [
    item("up-to-date", "Compute the return again if its documents, " +
      "expense claims or VAT calendar changed since", !ret.stale),
    item("check-layout", "Compare the boxes with the VAT 201 form on " +
      "EmaraTax; this layout is from the 2021 guide", null),
    item("box1-emirates", "Enter Box 1 for each emirate shown", null),
    item("fta-boxes", "Check that Boxes 2, 6 and 7 match the values " +
      "EmaraTax shows", null),
    item("input-tax-decided", "Enter the VAT your company claims on " +
      "every purchase", !codes.includes("INPUT_TAX_UNDECIDED")),
    item("decision17-review", "Review the purchases whose Decision 17 " +
      "conditions are not met", ret.decision17Mismatches.length === 0),
    ...(disclosure.length === 0 ? [] : [item("corrections", "Check " +
      "whether a voluntary disclosure is needed for the periods " +
      `starting ${disclosure.map((w) => w.periodStart).join(", ")}`,
    null)]),
    ...(negative ? [item("refund-choice", "Choose whether to ask for a " +
      "refund of the excess", null)] : []),
    item("pay-by-due", `Pay any tax due by ${ret.dueDate} (due date rule ` +
      `source: ${dueRuleStatus}; check the date on EmaraTax)`, null),
    item("record-reference", "Record the reference EmaraTax gives you " +
      "when you file", ret.filed !== null),
  ];
}
