import { fils } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { PdfDoc } from "../pdf";
import { carCosts, driverCosts, grand } from "./costs";
import { FINE_TEXT, type World } from "./model";
import { chargeViews } from "./see";
import { dayWord, kmText, momentWord } from "./words";

/**
 * The fleet reports as documents: the one `PdfDoc` each page offers as a
 * PDF on the letterhead, and (through DownloadDoc) as CSV and Excel, so
 * the three files agree. Amounts are fils cells: Hide amounts and the
 * IT role mask them inside every file. Only HR and the General manager
 * open the report.
 */
const nm = (d: DemoData, id: string | null): string => id === null
  ? "No driver on record" : d.people.person(id)?.name.en ?? id;

export function carsDoc(d: DemoData, w: World): PdfDoc {
  const costs = new Map(carCosts(d, w).map((c) => [c.vehicleId, c]));
  return { kind: "report", title: "Company cars report",
    subtitle: `As of ${dayWord(d.people.asOf)}`, landscape: true,
    meta: [["Cars", w.vehicles.length],
      ["In service", w.vehicles.filter((v) => v.status === "in-service")
        .length]],
    sections: [{ heading: "Cars", table: {
      columns: ["Plate", "Car", "Held by", "Status", "Registration ends",
        "Insurance ends", "Next service", "Odometer", "Cost so far"],
      rows: w.vehicles.map((v) => [d.fleet.plateText(v.plate),
        `${v.year} ${v.colour} ${d.fleet.vehicleName(v)}`,
        v.holder === null ? "Nobody" : nm(d, v.holder.employeeId),
        d.fleet.statusText[v.status], dayWord(v.registrationEndsOn),
        dayWord(v.insuranceEndsOn), dayWord(d.fleet.serviceDue(v).dueOn),
        kmText(v.odometerKm), { fils: costs.get(v.id)?.total ??
          fils(0n) }]),
      total: ["Total", "", "", "", "", "", "", "", { fils: grand(
        [...costs.values()].map((c) => c.total)) }] } },
    { paragraphs: ["Cost so far is fuel, service, repairs, tolls, " +
      "parking and the fines the company pays once signed off. Lease " +
      "rent is not in it."] }] };
}

export function finesDoc(d: DemoData, w: World): PdfDoc {
  return { kind: "report", title: "Traffic fines report",
    subtitle: `As of ${dayWord(d.people.asOf)}`, landscape: true,
    meta: [["Fines", w.fines.length], ["Open", w.fines.filter((f) =>
      f.status !== "closed").length]],
    sections: [{ heading: "Fines", table: {
      columns: ["Notice", "Date and time", "Car", "Driver", "Offence",
        "Black points", "Amount", "Status", "Early-payment window ends"],
      rows: w.fines.map((f) => [f.fine.number, momentWord(f.fine.at),
        d.fleet.plateText(f.vehicle.plate), nm(d, f.driverId),
        f.fine.offence, f.fine.points, { fils: f.fine.amount },
        FINE_TEXT[f.status], f.fine.discountEndsOn === null ? ""
          : dayWord(f.fine.discountEndsOn)]),
      total: ["Total", "", "", "", "", "", { fils: grand(w.fines.map(
        (f) => f.fine.amount)) }, "", ""] } },
    { heading: "Toll and parking lines", table: {
      columns: ["Date and time", "Car", "Driver", "Kind", "Operator",
        "Place", "Amount"],
      rows: chargeViews(d, w).map((c) => [momentWord(c.charge.at),
        d.fleet.plateText(c.vehicle.plate), nm(d, c.driverId),
        c.charge.kind === "toll" ? "Toll" : "Parking", c.charge.operator,
        c.charge.place, { fils: c.charge.amount }]) } },
    { paragraphs: ["Black points are as printed on each notice. A fine " +
      "recovered from an employee is only a proposal until signed off; " +
      "counsel confirms whether recovery from pay is allowed."] }] };
}

export function costsDoc(d: DemoData, w: World): PdfDoc {
  const cars = carCosts(d, w);
  return { kind: "report", title: "Fleet cost per car and per driver",
    subtitle: `As of ${dayWord(d.people.asOf)}`, landscape: true,
    sections: [{ heading: "Per car", table: {
      columns: ["Plate", "Fuel", "Service", "Repair", "Other", "Tolls",
        "Parking", "Fines paid by company", "Fines open", "Total"],
      rows: cars.map((c) => [d.fleet.plateText(w.vehicles.find((v) =>
        v.id === c.vehicleId)!.plate), { fils: c.fuel }, { fils: c.service },
      { fils: c.repair }, { fils: c.other }, { fils: c.tolls },
      { fils: c.parking }, { fils: c.fines }, { fils: c.open },
      { fils: c.total }]) } },
    { heading: "Per driver", table: {
      columns: ["Driver", "Fuel", "Tolls", "Parking", "Fines paid by " +
        "company", "Fines open", "Total"],
      rows: driverCosts(d, w).map((c) => [nm(d, c.employeeId),
        { fils: c.fuel }, { fils: c.tolls }, { fils: c.parking },
        { fils: c.fines }, { fils: c.open }, { fils: c.total }]) } }] };
}

/** Manual steps before and after (spec, 6): demo assumptions. */
export const STEPS: readonly { job: string; before: number;
  after: number }[] = [
  { job: "Find who drove at the time of a fine", before: 5, after: 0 },
  { job: "Tell the driver", before: 2, after: 0 },
  { job: "Decide who pays the fine", before: 4, after: 2 },
  { job: "Track registration, insurance and service dates",
    before: 3, after: 0 },
  { job: "Hand a car over", before: 4, after: 2 },
  { job: "Month-end cost of a car", before: 6, after: 1 },
];
