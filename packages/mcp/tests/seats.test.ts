import { describe, expect, it } from "vitest";
import { SEATS, type Seat } from "@payroll/ai";
import { buildDemoCompany } from "@payroll/demo-data";
import { DIRECTORY_FIELDS, NEVER_RETURNED, TOOL_NAMES, TOOL_POLICY,
  type ToolName, type ToolResult } from "../src/contract";
import { createDemoBackend, createMcpServer, demoSeat } from "../src/index";

const ON = "2026-10-15";
const company = buildDemoCompany();
const emps = company.employees;
const EXTRA = ["number", "location", "nationality", "joiningDate"];

/** The approver rule of the web demo (apps/web people.ts approverIn). */
function approverOf(id: string): string {
  const e = emps.find((x) => x.id === id)!;
  const senior = emps.filter((x) => x.departmentId === e.departmentId &&
    x.grade > e.grade && x.leavingDate === null)
    .sort((a, b) => b.grade - a.grade);
  const local = senior.filter((x) => x.location === e.location);
  const gm = emps.find((x) => x.jobKey === "general-manager")?.id
    ?? "emp-001";
  const pick = (local[0] ?? senior[0])?.id ?? gm;
  if (pick !== id) return pick;
  return emps.find((x) => x.jobKey === "hr-manager")!.id;
}

function objects(v: unknown, out: Record<string, unknown>[] = [])
  : Record<string, unknown>[] {
  if (Array.isArray(v)) v.forEach((x) => objects(x, out));
  else if (v !== null && typeof v === "object") {
    out.push(v as Record<string, unknown>);
    Object.values(v).forEach((x) => objects(x, out));
  }
  return out;
}
const people = (d: unknown) => objects(d).filter((o) =>
  typeof o.id === "string" && typeof o.name !== "undefined");
const keysOf = (d: unknown) => new Set(objects(d).flatMap(Object.keys));
const json = (v: unknown) => JSON.stringify(v) ?? "";

const SECRETS = emps.flatMap((e) => [e.emiratesId.value,
  e.emiratesId.value.replace(/\D/g, ""), e.iban?.value ?? "",
  e.labourPersonId]).filter((s) => s.length > 0);

const SKIP_KEY =
  /^(id|personId|employeeId|href|on|email|year|asOf|.*date.*|.*On)$/i;
/** Fail-closed amount detection, also over free text. */
function amountHits(v: unknown, path = ""): string[] {
  const hits: string[] = [];
  const text = (s: string, where: string) => {
    if (/AED\s*[\d٠-٩]/i.test(s)) hits.push(`${where}: AED ${s}`);
    if (/(?<![\w-])[\d٠-٩]{3,}(?![\w-])/.test(s)) {
      hits.push(`${where}: digits ${s}`);
    }
  };
  if (typeof v === "string") text(v, path);
  else if (typeof v === "number" || typeof v === "bigint") {
    if (/fils|amount|salary|net|gross|pay|money/i.test(path)) {
      hits.push(`${path}: number`);
    } else if (Math.abs(Number(v)) >= 100) hits.push(`${path}: ${v}`);
  } else if (Array.isArray(v)) {
    v.forEach((x, i) => hits.push(...amountHits(x, `${path}[${i}]`)));
  } else if (v !== null && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) {
      if (SKIP_KEY.test(k)) continue;
      if (/fils|salary|gross|netPay|amount/i.test(k) && x !== null &&
        x !== undefined) hits.push(`${path}.${k}: present`);
      else hits.push(...amountHits(x, `${path}.${k}`));
    }
  }
  return hits;
}

function sampleArgs(name: ToolName, query: string): Record<string, unknown> {
  if (name === "search_people") return { query };
  if (name === "find_report") return { query: "report" };
  return {};
}

/** The directory a seat can reach: the union of many one-letter queries. */
async function directory(server: { callTool(n: string, a: unknown)
  : Promise<ToolResult> }) {
  const found = new Map<string, Record<string, unknown>>();
  let total = 0;
  for (const q of "abcdefghijklmnopqrstuvwxyz".split("")) {
    const r = await server.callTool("search_people", { query: q,
      limit: 25 });
    for (const p of people(r.data)) found.set(String(p.id), p);
    total = Math.max(total, Number((r.data as { total?: number })?.total));
  }
  return { rows: [...found.values()], total };
}

async function runAll(seat: Seat, query = "a") {
  const ctx = demoSeat(seat);
  const server = createMcpServer({ backend: createDemoBackend(), ctx,
    on: ON });
  const out = {} as Record<ToolName, ToolResult>;
  for (const n of TOOL_NAMES) {
    out[n] = await server.callTool(n, sampleArgs(n, query));
  }
  return { server, ctx, out };
}

for (const seat of SEATS) {
  describe(`seat ${seat}`, () => {
    const allowed = TOOL_NAMES.filter((n) =>
      TOOL_POLICY[n].seats.includes(seat));
    const denied = TOOL_NAMES.filter((n) =>
      !TOOL_POLICY[n].seats.includes(seat));

    it("lists exactly the allowed tools", async () => {
      const { server } = await runAll(seat);
      const names = (await server.tools()).map((t) => t.name).sort();
      expect(names).toEqual([...allowed].sort());
    });

    it("refuses the tools the seat may not use, with no record", async () => {
      const { out } = await runAll(seat);
      for (const n of denied) {
        expect(out[n].refused, n).toBe(true);
        expect(people(out[n].data), n).toEqual([]);
        expect(json(out[n].data), n).not.toMatch(/fils/);
        for (const e of emps.slice(0, 40)) {
          expect(json(out[n]), n).not.toContain(e.fullName);
        }
      }
    });

    it("returns data for the allowed tools", async () => {
      const { out } = await runAll(seat);
      for (const n of allowed) {
        expect(out[n].refused, n).toBe(false);
        expect(out[n].data, n).not.toBeNull();
        expect(out[n].data, n).not.toBeUndefined();
      }
    });

    it("never returns a banned key or a real identifier", async () => {
      const { out, ctx } = await runAll(seat);
      const more = [ctx.personId];
      void more;
      for (const n of TOOL_NAMES) {
        const text = json(out[n]);
        const keys = keysOf(out[n].data);
        for (const k of NEVER_RETURNED) {
          expect(keys.has(k), `${n} key ${k}`).toBe(false);
          expect(text, `${n} ${k}`).not.toContain(`"${k}"`);
        }
        for (const s of SECRETS) expect(text, `${n} ${s}`).not.toContain(s);
      }
    });

    it("shows the directory fields the seat may read", async () => {
      const { out } = await runAll(seat);
      const rows = people(out.search_people.data);
      expect(rows.length).toBeGreaterThan(0);
      const allowedKeys = new Set(DIRECTORY_FIELDS[seat]);
      const hasExtra = seat === "hr" || seat === "gm";
      for (const r of rows) {
        for (const k of Object.keys(r)) {
          expect(allowedKeys.has(k), `${seat} sees field ${k}`).toBe(true);
        }
        for (const f of EXTRA) {
          expect(f in r, `${seat} ${f}`).toBe(hasExtra);
        }
      }
    });
  });
}

describe("seat employee scope", () => {
  const me = demoSeat("employee").personId;
  const colleague = emps.find((e) => e.id !== me)!;

  it("finds no colleague by name", async () => {
    const { server } = await runAll("employee");
    const r = await server.callTool("search_people",
      { query: colleague.fullName });
    const ids = people(r.data).map((p) => p.id);
    expect(ids.filter((i) => i !== me)).toEqual([]);
    expect(json(r)).not.toContain(colleague.fullName);
  });

  it("reads no other payslip", async () => {
    const { server, out } = await runAll("employee");
    const r = await server.callTool("explain_payslip",
      { employeeId: colleague.id });
    // Unknown arguments are rejected: an error with no data at all.
    expect(r.data === null || r.refused).toBe(true);
    expect(json(r)).not.toContain(colleague.id);
    expect(json(r)).not.toContain(colleague.fullName);
    expect(out.explain_payslip.data).not.toBeNull();
  });

  it("sees no approvals", async () => {
    const { server } = await runAll("employee");
    const r = await server.callTool("open_approvals",
      { employeeId: colleague.id });
    expect(r.refused).toBe(true);
    expect(people(r.data)).toEqual([]);
  });
});

describe("seat manager scope", () => {
  it("sees self and own reports only", async () => {
    const { server, ctx } = await runAll("manager");
    const reports = emps.filter((e) => approverOf(e.id) === ctx.personId)
      .map((e) => e.id);
    const d = await directory(server);
    const ids = d.rows.map((p) => String(p.id));
    expect(d.total).toBe(reports.length + 1);
    for (const i of ids) {
      expect([ctx.personId, ...reports], i).toContain(i);
    }
    expect(ids).toContain(ctx.personId);
    expect(ids.length).toBeLessThan(emps.length);
  });
});

describe("seat hr and gm scope", () => {
  for (const seat of ["hr", "gm"] as const) {
    it(`${seat} sees everyone with the extra fields`, async () => {
      const { server } = await runAll(seat);
      const d = await directory(server);
      expect(d.total).toBe(emps.length);
      expect(d.rows.length).toBe(emps.length);
      for (const p of d.rows) {
        for (const f of EXTRA) expect(p[f], f).toBeDefined();
      }
    });
  }
});

describe("seat it sees no pay", () => {
  it("refuses explain_payslip with the plain sentence", async () => {
    const { out } = await runAll("it");
    expect(out.explain_payslip.refused).toBe(true);
    expect(out.explain_payslip.message)
      .toContain("The IT manager sees no pay.");
  });

  it("holds no amount in any output, free text included", async () => {
    const { server } = await runAll("it");
    for (const q of ["a", "manager", "AED 5000 salary"]) {
      for (const n of TOOL_NAMES) {
        const r = await server.callTool(n, sampleArgs(n, q));
        expect(amountHits({ data: r.data, message: r.message }), `${n} ${q}`)
          .toEqual([]);
        expect(json(r)).not.toMatch(/fils/);
      }
    }
  });

  it("the detector itself catches amounts", () => {
    expect(amountHits({ message: "Net AED 1,234.56" }).length)
      .toBeGreaterThan(0);
    expect(amountHits({ text: "pays 12500 a month" }).length)
      .toBeGreaterThan(0);
    expect(amountHits({ id: "emp-012", joiningDate: "2024-03-01",
      year: 2026, days: 21, note: "21 days left" })).toEqual([]);
  });
});

describe("seat hr own payslip", () => {
  it("returns own lines with money, consistent with the demo", async () => {
    const { out, ctx } = await runAll("hr");
    const r = out.explain_payslip;
    expect(r.refused).toBe(false);
    expect(r.masked).toBe(false);
    const slip = company.payRun.payslips
      .find((p) => p.employeeId === ctx.personId)!.payslip;
    const fils = new Set(objects(r.data).map((o) => o.fils)
      .filter((f) => typeof f === "string"));
    expect(fils.size).toBeGreaterThan(0);
    expect(fils.has(String(slip.net))).toBe(true);
    for (const l of slip.earnings) {
      expect(fils.has(String(l.amount))).toBe(true);
    }
  });
});
