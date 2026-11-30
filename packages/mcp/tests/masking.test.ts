import { describe, expect, it } from "vitest";
import { MONEY_MASK, type Seat } from "@payroll/ai";
import { buildDemoCompany } from "@payroll/demo-data";
import type { ToolName, ToolResult } from "../src/contract";
import { createDemoBackend, createMcpServer, demoSeat } from "../src/index";

const company = buildDemoCompany();
const PAY_SEATS: Seat[] = ["employee", "manager", "hr", "gm"];
const APPROVAL_SEATS: Seat[] = ["manager", "hr", "gm"];

function objects(v: unknown, out: Record<string, unknown>[] = [])
  : Record<string, unknown>[] {
  if (Array.isArray(v)) v.forEach((x) => objects(x, out));
  else if (v !== null && typeof v === "object") {
    out.push(v as Record<string, unknown>);
    Object.values(v).forEach((x) => objects(x, out));
  }
  return out;
}
const json = (v: unknown) => JSON.stringify(v) ?? "";
const grouped = (n: bigint) => n.toString().replace(/\B(?=(\d{3})+$)/g, ",");

/** The plain, grouped and fils spellings of an amount in fils. */
function forms(f: bigint): RegExp[] {
  const a = f < 0n ? -f : f;
  const frac = (a % 100n).toString().padStart(2, "0");
  const whole = a / 100n;
  return [
    new RegExp(`(?<![\\d,.])${whole}\\.${frac}(?!\\d)`),
    new RegExp(`(?<![\\d,.])${grouped(whole)}\\.${frac}(?!\\d)`),
    new RegExp(`(?<!\\d)${a}(?!\\d)`),
  ];
}

async function call(seat: Seat, hide: boolean, tool: ToolName,
  args: Record<string, unknown> = {}): Promise<ToolResult> {
  const server = createMcpServer({ backend: createDemoBackend(),
    ctx: demoSeat(seat, hide), on: "2026-10-15" });
  return server.callTool(tool, args);
}

const moneyObjects = (d: unknown) => objects(d)
  .filter((o) => "fils" in o);
/** Money cells shown as the mask (objects { text: MONEY_MASK }). */
const maskTexts = (d: unknown) => objects(d)
  .filter((o) => o["text"] === MONEY_MASK).length;

describe("explain_payslip with Hide amounts on", () => {
  for (const seat of PAY_SEATS) {
    it(`${seat}: every amount is the mask`, async () => {
      const r = await call(seat, true, "explain_payslip");
      expect(r.refused).toBe(false);
      expect(r.masked).toBe(true);
      expect(moneyObjects(r.data)).toEqual([]);
      expect(maskTexts(r.data)).toBeGreaterThan(0);
      expect(json(r)).not.toMatch(/AED\s*[\d٠-٩]/);
      expect(json(r)).not.toContain('"fils"');
      const id = demoSeat(seat).personId;
      const slip = company.payRun.payslips
        .find((p) => p.employeeId === id)!.payslip;
      const values = [slip.net, slip.gross, slip.totalDeductions,
        ...slip.earnings.map((l) => l.amount),
        ...slip.deductions.map((l) => l.amount)]
        .filter((v) => v !== 0n);
      const text = json(r);
      for (const v of values) {
        for (const re of forms(v)) {
          expect(text, `${seat} ${v} ${re}`).not.toMatch(re);
        }
      }
    });

    it(`${seat}: the same call shows amounts when Hide is off`, async () => {
      const on = await call(seat, true, "explain_payslip");
      const off = await call(seat, false, "explain_payslip");
      expect(off.masked).toBe(false);
      expect(moneyObjects(off.data).length).toBeGreaterThan(0);
      expect(json(off)).not.toContain(MONEY_MASK);
      expect(moneyObjects(off.data).length).toBe(maskTexts(on.data));
    });
  }
});

describe("open_approvals with Hide amounts on", () => {
  const expenses = company.approvals.filter((a) =>
    a.kind === "expense" && a.amount !== null);
  for (const seat of APPROVAL_SEATS) {
    it(`${seat}: expense amounts are masked`, async () => {
      const on = await call(seat, true, "open_approvals");
      const off = await call(seat, false, "open_approvals");
      expect(on.refused).toBe(false);
      expect(moneyObjects(on.data)).toEqual([]);
      const text = json(on);
      for (const e of expenses) {
        for (const re of forms(e.amount!)) {
          expect(text, `${seat} ${e.id}`).not.toMatch(re);
        }
      }
      expect(maskTexts(on.data)).toBe(moneyObjects(off.data).length);
      if (seat === "gm") {
        expect(moneyObjects(off.data).length).toBeGreaterThan(0);
        expect(on.masked).toBe(true);
      }
    });
  }
});

describe("search_people and masking", () => {
  for (const seat of ["employee", "manager", "hr", "gm", "it"] as Seat[]) {
    it(`${seat}: the directory does not change`, async () => {
      const on = await call(seat, true, "search_people", { query: "a" });
      const off = await call(seat, false, "search_people", { query: "a" });
      expect(on.data).toEqual(off.data);
      expect(json(on)).not.toContain(MONEY_MASK);
    });
  }
});
