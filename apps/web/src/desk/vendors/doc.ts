import { fils } from "@payroll/engine";
import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import { owing, percentWords, totalProposed, type Standing }
  from "./model";

/**
 * The month's check against each vendor's agreement. Rate and
 * proposal cells are amounts, so Hide amounts and the IT rule mask them
 * in every file. Vendor staff are counted, never named. A proposal is
 * for finance to sign off; the agreement's own words decide.
 */
export function standingsDoc(list: readonly Standing[], today: string)
  : PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  return { kind: "report", landscape: true,
    title: "Outsourced vendors: agreed hours against check-ins",
    subtitle: `1 to ${d(today)}`,
    meta: [["Vendors", list.length], ["Proposed to finance",
      { fils: totalProposed(list) }]],
    sections: [
      { heading: "By vendor", table: { columns: ["Vendor", "Agreement",
        "Agreed hours", "Counted hours", "Missed hours", "Counted in 100",
        "Agreed in 100", "Rate per hour", "Proposed"],
      rows: list.map((x) => [x.vendor.name, x.vendor.agreementRef,
        x.contracted, x.checked, x.missed, percentWords(x.coverageTenths),
        x.vendor.slaPercent, { fils: fils(BigInt(x.vendor.rate)) },
        owing(x) ? { fils: x.proposal } : "None"]) } },
      { heading: "Short days", table: { columns: ["Vendor", "Day",
        "People counted", "Hours counted", "Hours short"],
      rows: list.flatMap((x) => x.shortDays.map((y) => [x.vendor.name,
        d(y.date), y.people, y.hours, y.short])) } },
      { heading: "About this check", paragraphs: [
        "Hours are counted from the check-ins at the premises: people " +
          "and hours, never names. A vendor below the agreed share has " +
          "its missed hours worked out at the agreed rate as a proposal. " +
          "Finance signs it off or declines it; the agreement decides, " +
          "and this page deducts nothing."] }] };
}
