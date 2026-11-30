import type { PdfDoc } from "../../pdf/types";
import { formatDate } from "../../i18n/format";
import { MIN_DAYS, tenths, type Picture } from "./model";

/** The zones' counts and kWh. No person, no amount of money. */
export function buildingDoc(p: Picture, label: string, today: string)
  : PdfDoc {
  return { kind: "report", landscape: true,
    title: "Building and energy: zones, last four weeks",
    subtitle: `As of ${formatDate(today, "en")}. Source: ${label}`,
    meta: [["Days read", p.days], ["Energy (kWh)", p.totalKwh],
      ["Used-under setting (percent)", p.setting]],
    sections: [
      { heading: "Zones", table: { columns: ["Zone", "Days",
        "Average occupancy", "Peak occupancy", "Energy (kWh)",
        "kWh per occupant-day"], rows: p.rows.map((r) => [r.zone.label,
        r.days, tenths(r.avgTenths), r.peak, r.kwh, r.perOccTenths === null
          ? "Not computed" : tenths(r.perOccTenths)]) } },
      { heading: "About this list", paragraphs: [
        "Per zone and day the source gives an average and a peak count " +
          "of people and the energy used. No one is identified. A " +
          "weekday is judged with " + String(MIN_DAYS) + " or more " +
          "days of data. A proposal is a question about space."] }] };
}
