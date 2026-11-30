import { describe, expect, it } from "vitest";
import { ApiError } from "../api";
import type { MobileApi } from "../api";
import { createMockApi } from "./mock-api";

const EMP = "emp-017";
const MGR = "emp-016";
const HR = "emp-028";
const GM = "emp-001";

const jobIds = async (api: MobileApi, id: string) =>
  (await api.home(id)).jobs.map((j) => j.id);

const code = async (p: Promise<unknown>): Promise<string> => {
  try { await p; } catch (e) {
    return e instanceof ApiError ? e.code : "OTHER";
  }
  return "NONE";
};

describe("people and home", () => {
  it("lists the four phone roles", async () => {
    const people = await createMockApi().people();
    expect(people.map((p) => p.role))
      .toEqual(["employee", "manager", "hr", "gm"]);
    expect(people.find((p) => p.role === "hr")?.name.ar).not.toBe("");
  });

  it("gives each role its own job list", async () => {
    const api = createMockApi();
    expect(await jobIds(api, EMP)).toEqual(["today", "leave", "payslips",
      "requests", "announcements", "messages", "tasks", "sign", "papers"]);
    expect(await jobIds(api, MGR)).toEqual(["approvals", "away", "team",
      "today", "leave", "payslips"]);
    expect(await jobIds(api, HR)).toEqual(["waiting", "expiries",
      "approvals", "today", "payslips"]);
    expect(await jobIds(api, GM)).toEqual(["approvals", "waiting",
      "expiries", "today", "payslips"]);
  });

  it("shows counts as badges", async () => {
    const api = createMockApi();
    const gm = await api.home(GM);
    const n = (await api.approvals(GM)).length;
    expect(gm.jobs.find((j) => j.id === "approvals")?.badge).toBe(n);
  });
});

describe("clock", () => {
  it("walks a legal day and counts the minutes", async () => {
    const api = createMockApi();
    await api.punch(EMP, "in", 480);
    await api.punch(EMP, "break-start", 720);
    await api.punch(EMP, "break-end", 750);
    const t = await api.punch(EMP, "out", 1020);
    expect(t.phase).toBe("done");
    expect(t.workedMinutes).toBe(510);
    expect(t.next).toEqual([]);
  });

  it("rejects illegal punches", async () => {
    const api = createMockApi();
    expect(await code(api.punch(EMP, "out", 600))).toBe("INVALID");
    await api.punch(EMP, "in", 480);
    expect(await code(api.punch(EMP, "in", 490))).toBe("INVALID");
    expect(await code(api.punch(EMP, "break-start", 400))).toBe("INVALID");
    expect((await api.today(EMP)).events).toHaveLength(1);
  });
});

describe("leave", () => {
  it("lists balances and records a new request", async () => {
    const api = createMockApi();
    const before = await api.leaveBalances(EMP);
    const r = await api.requestLeave(EMP, { typeId: "lt-annual",
      startDate: "2026-11-02", endDate: "2026-11-03" });
    expect(r.status).toBe("pending");
    expect((await api.myRequests(EMP)).map((x) => x.id)).toContain(r.id);
    const after = await api.leaveBalances(EMP);
    expect(after[0]?.pendingDays).toBe((before[0]?.pendingDays ?? 0) + 2);
  });

  it("refuses bad dates and unknown types", async () => {
    const api = createMockApi();
    expect(await code(api.requestLeave(EMP, { typeId: "lt-annual",
      startDate: "2026-11-05", endDate: "2026-11-01" }))).toBe("INVALID");
    expect(await code(api.requestLeave(EMP, { typeId: "nope",
      startDate: "2026-11-01", endDate: "2026-11-02" })))
      .toBe("NOT_FOUND");
  });
});

describe("payslips", () => {
  it("has lines that sum to the net", async () => {
    const api = createMockApi();
    const [s] = await api.payslips(EMP);
    const d = await api.payslip(EMP, s!.id);
    const sum = (k: string) => d.lines.filter((l) => l.kind === k)
      .reduce((n, l) => n + BigInt(l.fils), 0n);
    expect(sum("earning") - sum("deduction")).toBe(BigInt(d.netFils));
    expect(sum("total")).toBe(BigInt(d.netFils));
    expect(d.explain.length).toBeGreaterThan(0);
  });

  it("keeps the run's net untouched on the pay-run approval", async () => {
    const api = createMockApi();
    const run = (await api.approvals(GM)).find((a) => a.kind === "pay-run");
    expect(run?.amountFils).toBe("93373094");
  });

  it("does not show another person's payslip", async () => {
    const api = createMockApi();
    const [s] = await api.payslips(HR);
    expect(await code(api.payslip(EMP, s!.id))).toBe("NOT_FOUND");
  });
});

describe("approvals", () => {
  it("removes a decided item from the list", async () => {
    const api = createMockApi();
    const [first] = await api.approvals(MGR);
    expect(first).toBeDefined();
    await api.decide(MGR, first!.id, "approve");
    expect((await api.approvals(MGR)).map((a) => a.id))
      .not.toContain(first!.id);
    expect(await code(api.decide(MGR, first!.id, "approve")))
      .toBe("NOT_FOUND");
  });

  it("stops the maker and other people deciding", async () => {
    const api = createMockApi();
    expect(await code(api.decide(HR, "ap-001", "approve")))
      .toBe("NOT_ALLOWED");
    expect(await code(api.decide(EMP, "ap-002", "approve")))
      .toBe("NOT_ALLOWED");
  });
});

describe("lists and errors", () => {
  it("serves every list without failing", async () => {
    const api = createMockApi();
    expect((await api.tasks(EMP)).every((t) =>
      t.webPath.startsWith("tasks/"))).toBe(true);
    await api.announcements(EMP);
    await api.messages(EMP);
    await api.documentsToSign(EMP);
    expect((await api.papers(EMP)).length).toBeGreaterThan(0);
    await api.whoIsAway(MGR);
    expect((await api.teamToday(MGR)).length).toBeGreaterThan(0);
    expect((await api.waiting(HR)).length).toBeGreaterThan(0);
    expect((await api.expiries(GM)).length).toBeGreaterThan(0);
  });

  it("answers NOT_FOUND and NOT_ALLOWED", async () => {
    const api = createMockApi();
    expect(await code(api.home("emp-999"))).toBe("NOT_FOUND");
    expect(await code(api.today("emp-030"))).toBe("NOT_FOUND");
    expect(await code(api.waiting(EMP))).toBe("NOT_ALLOWED");
    expect(await code(api.teamToday(EMP))).toBe("NOT_ALLOWED");
  });

  it("is deterministic across instances", async () => {
    const a = createMockApi();
    const b = createMockApi();
    for (const id of [EMP, MGR, HR, GM]) {
      expect(await a.home(id)).toEqual(await b.home(id));
      expect(await a.payslips(id)).toEqual(await b.payslips(id));
      expect(await a.approvals(id)).toEqual(await b.approvals(id));
    }
  });
});
