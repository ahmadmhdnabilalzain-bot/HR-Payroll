import {
  expectedOf,
  finePdf,
  fmtFils,
  invoicePdf,
  paperPdf,
  SAMPLE_INVOICES,
  type SampleInvoice,
} from "@payroll/demo-data";
import type { DemoData } from "./types";

/**
 * The sample files of the document reader, as bytes (docs/specs/2026-11-
 * 29-document-intelligence.md). Six invoices come from the package; the
 * fine notice and the visa copy are made from this demo's own seeded
 * fine and expiry row, so they match something on file. The reader gets
 * only the bytes, exactly as for a dropped file.
 */
export interface SampleFile {
  id: string;
  title: string;
  fileName: string;
  /** The place this sample is meant for (a hint for the picker). */
  target: "payable" | "expense" | "pro-quote" | "it-cost" | "fine" |
    "employee-doc";
  bytes(): Uint8Array;
}

export type { SampleInvoice };
export { expectedOf, fmtFils, SAMPLE_INVOICES };

const TARGET_OF: Record<string, SampleFile["target"]> = {
  "it-monitors": "it-cost", "pro-fees": "pro-quote", garage: "payable",
  stationery: "expense", "it-monitors-copy": "it-cost",
  "wrong-total": "payable",
};

export function sampleFiles(d: DemoData, viewerId = ""): SampleFile[] {
  const inv = SAMPLE_INVOICES.map((s): SampleFile => ({ id: s.id,
    title: s.title, fileName: s.fileName, target: TARGET_OF[s.id] ??
      "payable", bytes: () => invoicePdf(s) }));
  const out = [...inv];
  const fine = d.fleet.fines.find((x) => x.id === "fine-004");
  const veh = fine === undefined ? undefined : d.fleet.vehicles.find((v) =>
    v.id === fine.vehicleId);
  if (fine !== undefined && veh !== undefined) {
    out.push({ id: "fine-notice", title: "Fine notice", fileName:
      "traffic-fine-notice.pdf", target: "fine", bytes: () => finePdf({
      number: fine.number, plate: d.fleet.plateText(veh.plate), at: fine.at,
      place: fine.place, offence: fine.offence, amountFils: fine.amount,
      points: fine.points, authority: fine.authority }) });
  }
  // A visa copy for the viewer's own paper when they hold one.
  const visas = d.expiry.feed().filter((r) => r.kind === "residence-visa" &&
    r.employeeId !== null);
  const visa = visas.find((r) => r.employeeId === viewerId) ?? visas[0];
  if (visa !== undefined) {
    const [y, m, day] = d.expiry.asOf.split("-");
    out.push({ id: "visa-copy", title: "Residence visa copy",
      fileName: "residence-visa-copy.pdf", target: "employee-doc",
      bytes: () => paperPdf({ kind: "Residence visa", holder:
        visa.holderName, number: "201/2026/4477310",
      issued: d.expiry.asOf, expires: `${Number(y) + 2}-${m}-${day}` }) });
  }
  return out;
}
