import type { Cell } from "../lib/csv";
import type { PdfDoc } from "../pdf";
import type { DemoData } from "../demo/data/types";
import { fils } from "@payroll/engine";
import {
  IT_REQUEST_TYPES,
  itRows,
  STATUS_TEXT,
  stockRows,
  type ItRow,
  type ItView,
} from "./model";

type S = Parameters<typeof itRows>[1];

/** The old way, from an email thread (a demo assumption, said so). */
export const STEPS_BEFORE: readonly string[] = [
  "Employee emails IT with what they need",
  "IT replies asking for the model and the site",
  "Employee emails their manager for a yes",
  "Manager replies by email",
  "IT checks the stock sheet by hand",
  "IT raises a purchase request",
  "IT types the device into the asset sheet",
  "IT tells the employee it is ready",
  "HR and IT chase the return when the person leaves"];

/** The new way: what a person still does. */
export const STEPS_AFTER: readonly string[] = [
  "Employee confirms the picked item and sends",
  "Manager signs off (only above class A)",
  "IT orders, only when the shelf is empty",
  "IT marks it delivered"];

/** What the system does that a person did before. */
export const DONE_FOR_YOU: readonly string[] = [
  "Picks the likely item and model from grade and what you hold",
  "Routes by cost class: the line manager signs only above class A",
  "Reserves the stock for the request",
  "Reminds the signer after their time is up",
  "Makes the asset record on delivery",
  "Takes stock off the shelf and raises a low-stock note",
  "Takes a replaced device back",
  "Lists equipment still held on the exit checklist"];

export interface ByType { type: string; label: string; total: number;
  open: number; delivered: number; declined: number;
  /** Average working days sent to delivered, or null. */
  days: number | null; target: number }

const daysBetween = (a: string, b: string): number =>
  Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

export function byType(d: DemoData, s: S): ByType[] {
  const rows = itRows(d, s);
  return IT_REQUEST_TYPES.map((type) => {
    const mine = rows.filter((r) => r.type === type);
    const done = mine.filter((r) => r.view === "delivered");
    const row = d.signing.table.find((x) => x.type === type);
    const taken = done.map((r) => {
      const at = s.itLog.find((e) => e.askId === r.id && e.kind ===
        "status" && e.status === "delivered");
      return at === undefined ? 0 : daysBetween(r.sentOn, at.on);
    });
    return { type, label: row?.label ?? type, total: mine.length,
      open: mine.filter((r) => !["delivered", "declined",
        "withdrawn"].includes(r.view)).length,
      delivered: done.length,
      declined: mine.filter((r) => r.view === "declined").length,
      days: taken.length === 0 ? null : taken.reduce((a, c) => a + c, 0) /
        taken.length, target: row?.slaDays ?? 0 };
  });
}

export function byStatus(d: DemoData, s: S): { view: ItView; n: number }[] {
  const rows = itRows(d, s);
  return (Object.keys(STATUS_TEXT) as ItView[]).map((view) => ({ view,
    n: rows.filter((r) => r.view === view).length }));
}

/** Money committed: ordered or delivered hardware and licences. */
export const committed = (rows: ItRow[]): bigint => rows.filter((r) =>
  r.view === "ordered" || r.view === "ready-to-collect" ||
  r.view === "delivered").reduce((n, r) => n + r.cost, 0n);

/** Automatic steps taken in this session: records, returns, holds. */
export const autoSteps = (d: DemoData, s: S): number =>
  s.itLog.filter((e) => (e.kind === "device" && e.auto) ||
    e.kind === "return").length + itRows(d, s).filter((r) =>
    r.reserved).length;

const avg = (n: number | null): string => n === null ? "none yet"
  : n.toFixed(1);

/** The report as rows (CSV) and as a PDF document. */
export function reportRows(d: DemoData, s: S, money: boolean): Cell[][] {
  const out: Cell[][] = [["By type", "Requests", "Open", "Delivered",
    "Declined", "Average days to deliver", "Target days"]];
  for (const t of byType(d, s)) {
    out.push([t.label, t.total, t.open, t.delivered, t.declined,
      avg(t.days), t.target]);
  }
  out.push([], ["By status", "Requests"]);
  for (const x of byStatus(d, s)) out.push([STATUS_TEXT[x.view], x.n]);
  out.push([], ["Stock", "In stock", "Reserved", "Available",
    "Reorder level", "Low"]);
  for (const x of stockRows(d, s)) {
    out.push([x.name, x.inStock, x.reserved, x.available,
      x.reorderLevel, x.low ? "Yes" : "No"]);
  }
  if (money) {
    out.push([], ["Committed to equipment", { fils: fils(committed(
      itRows(d, s))) }]);
  }
  out.push([], ["Manual steps", "Count"],
    ["Before (email and sheets)", STEPS_BEFORE.length],
    ["After (this flow)", STEPS_AFTER.length]);
  return out;
}

export function reportPdf(d: DemoData, s: S, money: boolean): PdfDoc {
  const rows = itRows(d, s);
  return { kind: "report", title: "IT requests report",
    subtitle: "Requests by type and status, turnaround and stock",
    landscape: true,
    sections: [
      { heading: "By type", table: { columns: ["Request", "Requests",
        "Open", "Delivered", "Declined", "Average days", "Target days"],
      rows: byType(d, s).map((t) => [t.label, t.total, t.open,
        t.delivered, t.declined, avg(t.days), t.target]) } },
      { heading: "By status", table: { columns: ["Status", "Requests"],
        rows: byStatus(d, s).map((x) => [STATUS_TEXT[x.view], x.n]) } },
      { heading: "Stock", table: { columns: ["Item", "In stock",
        "Reserved", "Available", "Reorder level", "Low"],
      rows: stockRows(d, s).map((x) => [x.name, x.inStock, x.reserved,
        x.available, x.reorderLevel, x.low ? "Yes" : "No"]) } },
      ...(money ? [{ heading: "Cost", kvs: [["Committed to equipment",
        { fils: fils(committed(rows)) }] as [string, Cell]] }] : []),
      { heading: "Manual steps before and after", kvs: [
        ["Before (email and sheets)", STEPS_BEFORE.length],
        ["After (this flow)", STEPS_AFTER.length]],
      paragraphs: ["Before: " + STEPS_BEFORE.join("; ") + ".",
        "After: " + STEPS_AFTER.join("; ") + ".",
        "The old count is a demo assumption from an email process."] }],
  };
}
