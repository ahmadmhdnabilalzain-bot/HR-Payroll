import { describe, expect, it } from "vitest";
import { orderAmounts } from "../../src/purchase/derive";
import type { Order } from "../../src/purchase/model";
import { orderPdf, type OrderPdfCtx } from "../../src/purchase/order-pdf";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { withViewer } from "../../src/pdf";
import { pdfText } from "../helpers/pdf-text";

/**
 * The order PDF (area 3): a three-line order on the letterhead, built
 * twice the same way, with the number, the version, the supplier from
 * Payables' master, the lines, the totals, the terms and the
 * signatures; Arabic labels in Arabic mode.
 */
const ORDER: Order = { id: "po-1", number: "PO-0007", version: 2,
  supplierId: "sup-s1", reqId: null, rfqId: null, costCentre: "CC-110",
  lines: [
    { id: "pol-1", description: "Laptop 14 inch", qtyMilli: 3000,
      unitFils: 350_000, taxCode: "SR", account: "6110", itemId: null },
    { id: "pol-2", description: "Docking station", qtyMilli: 2500,
      unitFils: 40_000, taxCode: "SR", account: "6110", itemId: null },
    { id: "pol-3", description: "Setup service", qtyMilli: 1000,
      unitFils: 75_000, taxCode: "ZR", account: "6420", itemId: null }],
  terms: { payDays: 45, deliveryDate: "2026-12-20",
    deliverTo: "Head office, floor 3", notes: "Deliver on weekdays." },
  state: "sent", route: ["department-head", "gm"],
  signs: [{ role: "department-head", by: "emp-001", on: "2026-11-28",
    verdict: "sign-off", reason: "" }, { role: "gm", by: "emp-003",
    on: "2026-11-29", verdict: "sign-off", reason: "" }],
  versions: [{ version: 1, lines: [], terms: { payDays: 30,
    deliveryDate: "2026-12-15", deliverTo: "", notes: "" },
  reason: "Price change", by: "emp-028", on: "2026-11-27" }],
  by: "emp-028", on: "2026-11-25", submittedBy: "emp-028",
  sentOn: "2026-11-30", closedOn: null, closeReason: "" };

const NAMES: Record<string, string> = { "emp-001": "Sara Al Mansoori",
  "emp-003": "Khalid Rahman" };
const ctx = (lang: "en" | "ar"): OrderPdfCtx => ({ lang,
  supplier: { name: "Gulf Peak Technology Trading LLC",
    nameAr: "الخليج بيك لتجارة التقنية ذ.م.م", trn: "100234567800003",
    address: "Office 1204, Business Tower, Khalifa Street" },
  who: (id) => NAMES[id] ?? id, centre: "Information technology",
  today: "2026-11-30" });

describe("order PDF", () => {
  it("holds the number, version, supplier, lines, totals and terms", () => {
    const d = orderPdf(ORDER, ctx("en"));
    expect(d.title).toBe("Purchase order");
    expect(d.subtitle).toBe("PO-0007, version 2");
    expect(d.reference).toBe("PO-0007-v2");
    expect(d.generatedOn).toBe("2026-11-30");
    expect(d.to).toEqual(["Gulf Peak Technology Trading LLC",
      "Office 1204, Business Tower, Khalifa Street",
      "TRN 1002 3456 7800 003"]);
    expect(d.meta).toContainEqual(["Version", "2"]);
    const lines = d.sections[0]!.table!;
    expect(lines.rows).toHaveLength(3);
    expect(lines.rows.map((r) => r[1])).toEqual(["Laptop 14 inch",
      "Docking station", "Setup service"]);
    expect(lines.rows[1]![3]).toBe("2.5");
    const a = orderAmounts(ORDER);
    expect(d.sections[1]!.kvs!.map(([, v]) => v)).toEqual([
      { fils: BigInt(a.net) }, { fils: BigInt(a.vat) },
      { fils: BigInt(a.gross) }]);
    expect(a.net).toBe(1_050_000 + 100_000 + 75_000);
    expect(d.sections[2]!.kvs).toContainEqual(["Deliver to",
      "Head office, floor 3"]);
    expect(d.signers).toEqual([
      { name: "Sara Al Mansoori", role: "Department head",
        signedOn: "2026-11-28" },
      { name: "Khalid Rahman", role: "General manager",
        signedOn: "2026-11-29" }]);
  });
  it("is the same file every time, and its text reads back", () => {
    const one = buildPdfBytes(orderPdf(ORDER, ctx("en")));
    const two = buildPdfBytes(orderPdf(ORDER, ctx("en")));
    expect(Buffer.from(one).equals(Buffer.from(two))).toBe(true);
    const text = pdfText(one).join("\n");
    for (const want of ["Purchase order", "PO-0007, version 2",
      "Gulf Peak Technology Trading LLC", "Laptop 14 inch",
      "Docking station", "Setup service", "Total with VAT",
      "Head office, floor 3", "Sara Al Mansoori", "Khalid Rahman",
      "Within 45 days of the bill"]) {
      expect(text).toContain(want);
    }
  });
  it("masks every amount for a viewer who hides them", () => {
    const d = withViewer(orderPdf(ORDER, ctx("en")),
      { hideAmounts: true, role: "hr" });
    const text = pdfText(buildPdfBytes(d)).join("\n");
    expect(text).not.toMatch(/3,500\.00|10,500\.00/);
    expect(text).toContain("PO-0007");
  });
  it("speaks Arabic in Arabic mode, version included", () => {
    const d = orderPdf(ORDER, ctx("ar"));
    expect(d.lang).toBe("ar");
    expect(d.title).toBe("أمر شراء");
    expect(d.subtitle).toBe("PO-0007، الإصدار 2");
    expect(d.to![0]).toBe("الخليج بيك لتجارة التقنية ذ.م.م");
    expect(d.sections[0]!.table!.columns).toContain("الوصف");
    expect(d.sections[1]!.heading).toBe("الإجماليات");
    expect(d.meta).toContainEqual(["الإصدار", "2"]);
    expect(d.signers!.map((x) => x.role)).toEqual(["رئيس القسم",
      "المدير العام"]);
  });
  it("says so on an order that is not signed off", () => {
    const d = orderPdf({ ...ORDER, state: "draft", signs: [] },
      ctx("en"));
    expect(d.signers).toBeUndefined();
    expect(d.sections[2]!.paragraphs!.join(" ")).toContain(
      "Not signed off");
  });
});
