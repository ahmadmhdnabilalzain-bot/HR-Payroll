import { fils } from "@payroll/engine";
import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import type { PlanView } from "./model";

/**
 * A share plan's statement: holders, units granted and vested, the
 * value at the price the finance team typed, and each holder's share of
 * the pool the finance team typed. Value and share cells are amounts,
 * so Hide amounts and the IT rule mask them in every file. The product
 * works out no valuation of its own.
 */
export function planDoc(v: PlanView, today: string): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  const p = v.plan;
  return { kind: "report", landscape: true,
    title: `Share plan statement: ${p.name}`,
    subtitle: `As at ${d(today)}`,
    meta: [["Price per unit", { fils: fils(BigInt(p.unitPrice)) }],
      ["Price entered", `${d(p.priceOn)} by ${p.priceBy}`],
      ["Units granted", v.totalUnits], ["Units vested", v.totalVested]],
    sections: [
      { heading: "Holders", table: { columns: ["Person", "Granted on",
        "Units granted", "Units vested", "Units not yet vested",
        "Vested at the entered price", "Share of the pool"],
      rows: v.holders.map((h) => [h.name, d(h.grantedOn), h.granted,
        h.vested, h.unvested, { fils: h.value }, h.poolShare === null
          ? "None entered" : { fils: h.poolShare }]),
      total: ["Total", "", v.totalUnits, v.totalVested, v.totalUnits -
        v.totalVested, { fils: v.totalValue }, p.pool === null ? ""
        : { fils: fils(BigInt(p.pool.amount)) }] } },
      { heading: "About this statement", paragraphs: [
        "The unit price and the pool were typed by the finance team, " +
          "with the dates shown. The product only multiplies units by " +
          "that price and shares the pool by units granted; it works " +
          "out no valuation and makes no forecast. Vesting follows the " +
          `plan's terms: ${String(p.vestMonths)} months, evenly each ` +
          `month after ${String(p.cliffMonths)}. The plan's own ` +
          "documents decide."] }] };
}
