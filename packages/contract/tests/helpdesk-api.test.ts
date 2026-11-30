import { describe, expect, it } from "vitest";
import {
  ERROR_STATUS,
  EXAMPLES,
  HELPDESK_ROUTES,
  HELPDESK_STATUSES,
  HELPDESK_TRANSITIONS,
  HelpdeskReplyCreate,
  HelpdeskSettings,
  HelpdeskTicketCreate,
  ROUTES,
  SCHEMAS,
} from "../src/index";

describe("helpdesk API contract", () => {
  it("every helpdesk route is in ROUTES, once, under /v1/helpdesk", () => {
    for (const r of HELPDESK_ROUTES) {
      expect(ROUTES.filter((x) => x.id === r.id)).toHaveLength(1);
      expect(r.path.startsWith("/v1/helpdesk/")).toBe(true);
    }
    expect(new Set(HELPDESK_ROUTES.map((r) => `${r.method} ${r.path}`))
      .size).toBe(HELPDESK_ROUTES.length);
  });

  it("its refusals have statuses", () => {
    expect(ERROR_STATUS.HELPDESK_READ_ONLY).toBe(403);
    expect(ERROR_STATUS.HELPDESK_NOT_FOUND).toBe(404);
    expect(ERROR_STATUS.HELPDESK_BAD_TRANSITION).toBe(409);
    expect(ERROR_STATUS.HELPDESK_NO_QUEUE).toBe(422);
  });

  it("every named schema has an example that parses", () => {
    for (const name of Object.keys(SCHEMAS).filter((n) =>
      n.startsWith("Helpdesk"))) {
      const ex = EXAMPLES[name];
      expect(ex, name).toBeDefined();
      expect(SCHEMAS[name]!.safeParse(ex).success, name).toBe(true);
    }
  });

  it("the transition table ends at closed", () => {
    expect(Object.keys(HELPDESK_TRANSITIONS).sort())
      .toEqual([...HELPDESK_STATUSES].sort());
    expect(HELPDESK_TRANSITIONS.closed).toEqual([]);
    expect(HELPDESK_TRANSITIONS.resolved).toEqual(["open", "closed"]);
  });

  it("a ticket body drops what the server owns", () => {
    const r = HelpdeskTicketCreate.parse({ subject: "s", body: "b",
      status: "closed", ref: "HD-9999", assignee: "x" });
    expect(r).not.toHaveProperty("status");
    expect(r).not.toHaveProperty("ref");
    expect(r.kind).toBe("staff");
    expect(HelpdeskReplyCreate.parse({ text: "t" }).then).toBe("open");
  });

  it("the hours must name real days and minutes", () => {
    const ok = { workDays: [1, 2], startMin: 480, endMin: 1020,
      warnPct: 75 };
    expect(HelpdeskSettings.safeParse(ok).success).toBe(true);
    expect(HelpdeskSettings.safeParse({ ...ok, workDays: [7] }).success)
      .toBe(false);
    expect(HelpdeskSettings.safeParse({ ...ok, warnPct: 100 }).success)
      .toBe(false);
  });
});
