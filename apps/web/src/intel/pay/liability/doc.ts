import type { PdfDoc } from "../../../pdf/types";
import type { TickerView } from "./model";

type Name = (id: string) => string;

/**
 * The ticker as one document (PDF, CSV, Excel read the same rows).
 * `persons` is false for the finance seat: totals only, never one
 * person's pay. Money cells are amounts, so Hide amounts and the IT
 * rule mask them in every file.
 */
export function liabilityDoc(v: TickerView, method: string, name: Name,
  persons: boolean): PdfDoc {
  const d = v.day;
  return { kind: "report", landscape: true,
    title: "End-of-service and unused-leave liability",
    subtitle: `As at ${v.today}`,
    meta: [["Method", method], ["As at", v.today],
      ["People counted", d.rows.length],
      ["Gratuity figure", `computed entitlement, ${v.gratuityStatus} source`],
      ["Leave figure", `computed from the leave balance, ${v.leaveStatus}`]],
    sections: [
      { heading: "Company", kvs: [["End of service", { fils:
        d.gratuityTotal }], ["Unused leave", { fils: d.leaveTotal }],
      ["Total", { fils: d.total }]] },
      ...(v.flow.length === 0 ? [] : [{ heading: "Next 12 months",
        table: { columns: ["Month end", "Liability", "Change",
          "Paid out to leavers"], rows: v.flow.map((m) => [m.monthEnd,
          { fils: m.liability }, { fils: m.change, signed: true },
          { fils: m.outflow }]) } }]),
      ...(!persons ? [] : [{ heading: "By person",
        table: { columns: ["Person", "End of service", "Leave days",
          "Leave value", "Total"],
        rows: d.rows.map((r) => [name(r.employeeId),
          r.gratuityCharge === null ? r.gratuity.reason
            : { fils: r.gratuityCharge }, r.leaveHalves / 2,
          { fils: r.leaveValue }, { fils: r.total }]) } }]),
      { heading: "Basis", paragraphs: [v.basis, ...v.assumptions] }] };
}
