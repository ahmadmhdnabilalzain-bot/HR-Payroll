import { describe, expect, it } from "vitest";
import { renderTablePdf, type TableDoc } from "../src/export/pdf-table";
import { pdfText } from "./helpers/pdf-text";

const col = (label: string) => ({ label, align: "left" as const,
  width: 1 });

const doc = (n: number, extra: Partial<TableDoc> = {}): TableDoc => ({
  title: "Payroll register", meta: [["Company", "Example LLC"]],
  columns: Array.from({ length: n }, (_, i) => col(`Col${i}`)),
  rows: [["alpha", "beta", "gamma"], ["delta", "eps", "zeta"],
    ["eta", "theta", "iota"]],
  notes: ["Product check, not a legal finding."], ...extra });

describe("renderTablePdf", () => {
  it("renders title, cells and notes as text", async () => {
    const bytes = await renderTablePdf(doc(3), new Date("2026-03-01"));
    expect(Buffer.from(bytes.subarray(0, 5)).toString()).toBe("%PDF-");
    const { text, firstPage } = await pdfText(bytes);
    for (const s of ["Payroll register", "alpha", "theta", "zeta",
      "Product check, not a legal finding.", "Col2"]) {
      expect(text).toContain(s);
    }
    expect(firstPage.height).toBeGreaterThan(firstPage.width);
  });

  it("is landscape above 6 columns and repeats headers", async () => {
    const many = doc(7, { rows: Array.from({ length: 80 }, (_, i) =>
      [`r${i}`]) });
    const { firstPage, pages, text } = await pdfText(
      await renderTablePdf(many, new Date("2026-03-01")));
    expect(firstPage.width).toBeGreaterThan(firstPage.height);
    expect(pages).toBeGreaterThan(1);
    expect(text.split("Col6").length - 1).toBe(pages);
  });

  it("draws a QR code with its caption", async () => {
    const bytes = await renderTablePdf(doc(3, { qr: {
      text: "https://verify.example.test#v1.x", caption: "Check this" } }),
    new Date("2026-03-01"));
    expect((await pdfText(bytes)).text).toContain("Check this");
  });
});
