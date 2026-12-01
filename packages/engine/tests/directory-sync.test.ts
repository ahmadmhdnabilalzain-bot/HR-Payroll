import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DIR_DEFAULT_ATTRS,
  DIR_DEFAULT_GROUP_SEATS,
  DIR_DEFAULT_WINNERS,
  DIR_SEAT_IDS,
  connectorOf,
  planSync,
  replayWrites,
  writesOfPlan,
  type DirRecord,
  type HrRecord,
  type SyncPlan,
} from "../src/directory/index";

/** A small fictional HR list in the demo's staff-number form. */
const HR: HrRecord[] = [
  { employeeNumber: "ZDB-0001", name: "Layla Demo", email:
    "layla@zarqan-demo.example", department: "Payroll",
    jobTitle: "HR manager", managerNumber: "", seat: "hr-manager",
    status: "active" },
  { employeeNumber: "ZDB-0002", name: "Omar Demo", email:
    "omar@zarqan-demo.example", department: "Treasury",
    jobTitle: "Analyst", managerNumber: "ZDB-0001", seat: "employee",
    status: "active" },
  { employeeNumber: "ZDB-0003", name: "Noor Demo", email:
    "noor@zarqan-demo.example", department: "Treasury",
    jobTitle: "Analyst", managerNumber: "ZDB-0001", seat: "employee",
    status: "leaver" },
  { employeeNumber: "ZDB-0004", name: "Sami Demo", email:
    "sami@zarqan-demo.example", department: "Operations",
    jobTitle: "Clerk", managerNumber: "ZDB-0001", seat: "employee",
    status: "active" },
];

const acct = (h: HrRecord, over: Partial<DirRecord> = {},
  values: Partial<DirRecord["values"]> = {}): DirRecord => ({
  objectId: `dir-test-${h.employeeNumber}`,
  employeeNumber: h.employeeNumber,
  values: { displayName: h.name, mail: h.email, department:
    h.department, jobTitle: h.jobTitle, manager: h.managerNumber,
    ...values },
  groups: [`zarqan-grp-${h.seat}`],
  enabled: true,
  ...over,
});

const input = (hr: HrRecord[], directory: DirRecord[]) => ({
  hr, directory, attrs: DIR_DEFAULT_ATTRS,
  groupSeats: DIR_DEFAULT_GROUP_SEATS, winners: DIR_DEFAULT_WINNERS,
});

const MONEY_KEY = /salary|amount|pay|fils|money|rate|bonus|wage|aed/i;

/** Every key of every value in the object, nested. */
function keysOf(v: unknown, out: string[] = []): string[] {
  if (Array.isArray(v)) v.forEach((x) => keysOf(x, out));
  else if (v !== null && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) {
      out.push(k);
      keysOf(x, out);
    }
  }
  return out;
}

describe("the Demo connectors", () => {
  it("are labelled exactly and say they are Demo connectors", () => {
    expect(connectorOf("directory-a").describe()).toEqual({
      id: "directory-a", label: "Directory A (Demo connector)",
      demo: true });
    expect(connectorOf("directory-b").describe().label)
      .toBe("Directory B (Demo connector)");
  });

  it("give the same accounts for the same HR data", () => {
    const a = connectorOf("directory-a");
    expect(a.list(HR)).toEqual(a.list(HR));
  });

  it("use only fictional mail domains", () => {
    const mails = connectorOf("directory-a").list(HR)
      .map((r) => r.values.mail);
    for (const m of mails) {
      expect(m.endsWith("@zarqan-demo.example") ||
        m.endsWith(".alt@zarqan-demo.example")).toBe(true);
    }
  });
});

describe("the planner", () => {
  it("proposes a create for a joiner with no account", () => {
    const plan = planSync(input(HR, []));
    expect(plan.create.map((c) => c.employeeNumber)).toEqual(
      ["ZDB-0001", "ZDB-0002", "ZDB-0004"]);
  });

  it("proposes a disable, never a delete, for an active leaver", () => {
    const dir = [acct(HR[2]!)];
    const plan = planSync(input(HR, dir));
    expect(plan.disable).toEqual([{ employeeNumber: "ZDB-0003",
      name: "Noor Demo" }]);
    expect(plan.create.some((c) => c.employeeNumber === "ZDB-0003"))
      .toBe(false);
  });

  it("flags an account disabled while HR has the person active", () => {
    const dir = [acct(HR[1]!, { enabled: false })];
    const plan = planSync(input(HR, dir));
    expect(plan.flags).toContainEqual({ kind: "disabled-but-active",
      employeeNumber: "ZDB-0002", name: "Omar Demo" });
    expect(plan.disable).toEqual([]);
  });

  it("flags a directory account with no HR record and keeps it", () => {
    const dir = [acct(HR[0]!), { objectId: "x", employeeNumber:
      "ZDB-C0901", values: { displayName: "Contractor Demo", mail: "",
      department: "", jobTitle: "", manager: "" }, groups: [],
      enabled: true }];
    const plan = planSync(input([HR[0]!], dir));
    expect(plan.flags).toContainEqual({ kind: "unmatched",
      employeeNumber: "ZDB-C0901", name: "Contractor Demo" });
    expect(plan.disable).toEqual([]);
  });

  it("lets the directory win name and email, HR win job title", () => {
    const dir = [acct(HR[1]!, {}, { mail: "omar.alt@zarqan-demo.example",
      jobTitle: "Senior analyst" })];
    const plan = planSync(input(HR, dir));
    expect(plan.update).toContainEqual({ employeeNumber: "ZDB-0002",
      name: "Omar Demo", field: "email", side: "hr",
      from: "omar@zarqan-demo.example",
      to: "omar.alt@zarqan-demo.example" });
    expect(plan.update).toContainEqual({ employeeNumber: "ZDB-0002",
      name: "Omar Demo", field: "jobTitle", side: "directory",
      from: "Senior analyst", to: "Analyst" });
  });

  it("flags a field with no winner rule and never applies it", () => {
    const dir = [acct(HR[1]!, {}, { manager: "ZDB-0009" })];
    const plan = planSync(input(HR, dir));
    expect(plan.conflicts).toEqual([{ employeeNumber: "ZDB-0002",
      name: "Omar Demo", field: "managerNumber", hr: "ZDB-0001",
      directory: "ZDB-0009" }]);
    expect(writesOfPlan(plan).some((w) => w.op === "set" &&
      w.field === "managerNumber")).toBe(false);
  });

  it("counts every row it lists", () => {
    const dir = [acct(HR[1]!, { enabled: false }), acct(HR[2]!)];
    const plan = planSync(input(HR, dir));
    expect(plan.counts).toEqual({ create: plan.create.length,
      update: plan.update.length, disable: plan.disable.length,
      conflicts: plan.conflicts.length, flags: plan.flags.length });
  });
});

describe("the preview and the writes", () => {
  it("holds no money field, key or value", () => {
    const dir = connectorOf("directory-a").list(HR);
    const plan: SyncPlan = planSync(input(HR, dir));
    const keys = keysOf({ plan, writes: writesOfPlan(plan) });
    for (const k of keys) expect(MONEY_KEY.test(k)).toBe(false);
  });

  it("applies after replay to nothing left to do", () => {
    const dir = connectorOf("directory-b").list(HR);
    const first = planSync(input(HR, dir));
    const w = writesOfPlan(first);
    const after = replayWrites(HR, dir, w, DIR_DEFAULT_ATTRS,
      DIR_DEFAULT_GROUP_SEATS);
    const second = planSync(input(after.hr, after.directory));
    expect(second.update).toEqual([]);
    expect(second.create).toEqual([]);
    expect(second.disable).toEqual([]);
  });

  it("names the seats from the access model, none invented", () => {
    expect(DIR_SEAT_IDS).toContain("hr-manager");
    expect(DIR_SEAT_IDS).toContain("it-administrator");
    expect(DIR_SEAT_IDS.length).toBe(11);
  });
});

describe("no delete path", () => {
  it("has no code line that deletes, removes or purges", () => {
    const dir = join(__dirname, "../src/directory");
    const bad = /\b(delete|remove|destroy|purge|drop)\w*/i;
    for (const f of readdirSync(dir)) {
      const lines = readFileSync(join(dir, f), "utf8").split("\n");
      for (const line of lines) {
        const t = line.trim();
        if (t.startsWith("*") || t.startsWith("//") ||
          t.startsWith("/*")) continue;
        expect(bad.test(t), `${f}: ${t}`).toBe(false);
      }
    }
  });
});
