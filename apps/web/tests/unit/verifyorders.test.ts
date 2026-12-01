import { describe, expect, it } from "vitest";
import { ordersFor } from "../../src/verifyorders/access";
import { verifyLinkAudit } from "../../src/verifyorders/audit";
import { daysBefore, dayDiff, foldOrders, isRealDate, PROVIDER_NAME,
  statusOf, type Stamp } from "../../src/verifyorders/model";
import { reduceVerifyLink, VERIFYLINK_INITIAL, type VerifyLinkAction }
  from "../../src/verifyorders/state";
import type { Role } from "../../src/demo/state";
import { HIREPLUS_OFF, mirrorHireplus } from "../../src/hireplus/mirror";
import { HIREPLUS_INITIAL, reduceHirePlus }
  from "../../src/hireplus/state";

const D = "2026-12-01";
const hr = (on = D): Stamp => ({ by: "emp-001", role: "hr", on });
const subject = { kind: "candidate" as const, id: "cand-001" };
const ALL = ["identity", "employment", "education"] as const;

// The order log is gated by the hiring switch, which is off by default.
// Turn it on (as HR would) before any test or fixture runs.
mirrorHireplus(reduceHirePlus(HIREPLUS_INITIAL, { type: "hireplus-switch",
  feature: "verifylink", on: true, by: "emp-001", role: "hr", at: D })
  .hireOn);

/** Returns the value, or throws a clear error when it is missing. */
function must<T>(v: T | undefined, why: string): T {
  if (v === undefined) throw new Error(`expected ${why}`);
  return v;
}

type S = typeof VERIFYLINK_INITIAL;
const run = (s: S, a: VerifyLinkAction): S => reduceVerifyLink(s, a);
const orderOf = (s: S) =>
  must(foldOrders(s.verifyLinkLog).orders[0], "a verify order");

/** An order with consent, all three checks, every document received. */
function readyToSend(): { s: S; id: string } {
  let s = run(VERIFYLINK_INITIAL, { type: "verifyorders-open", subject,
    st: hr() });
  const id = orderOf(s).id;
  s = run(s, { type: "verifyorders-consent", orderId: id, date: D,
    note: "Written consent on file", st: hr() });
  s = run(s, { type: "verifyorders-checks", orderId: id, checks: [...ALL],
    st: hr() });
  for (const check of ALL) {
    for (const step of ["requested", "received"] as const) {
      s = run(s, { type: "verifyorders-doc", orderId: id, check, step,
        st: hr() });
    }
  }
  return { s, id };
}

describe("consent comes first", () => {
  it("refuses checks, documents and send before consent", () => {
    let s = run(VERIFYLINK_INITIAL, { type: "verifyorders-open", subject,
      st: hr() });
    const id = orderOf(s).id;
    const before = s;
    s = run(s, { type: "verifyorders-checks", orderId: id,
      checks: ["identity"], st: hr() });
    expect(s).toBe(before);
    s = run(s, { type: "verifyorders-doc", orderId: id, check: "identity",
      step: "requested", st: hr() });
    expect(s).toBe(before);
    s = run(s, { type: "verifyorders-send", orderId: id, st: hr() });
    expect(s).toBe(before);
    expect(statusOf(orderOf(s), D)).toBe("consent");
  });

  it("records the date, the person and the note", () => {
    let s = run(VERIFYLINK_INITIAL, { type: "verifyorders-open", subject,
      st: hr() });
    const id = orderOf(s).id;
    s = run(s, { type: "verifyorders-consent", orderId: id, date: D,
      note: "  Written consent on file  ", st: hr() });
    const c = orderOf(s).consent;
    expect(c).toMatchObject({ by: "emp-001", role: "hr", on: D,
      date: D, note: "Written consent on file" });
    expect(statusOf(orderOf(s), D)).toBe("checks");
  });

  it("refuses an empty note, a second consent and a future date", () => {
    let s = run(VERIFYLINK_INITIAL, { type: "verifyorders-open", subject,
      st: hr() });
    const id = orderOf(s).id;
    const before = s;
    expect(run(s, { type: "verifyorders-consent", orderId: id, date: D,
      note: "   ", st: hr() })).toBe(before);
    expect(run(s, { type: "verifyorders-consent", orderId: id,
      date: "2026-12-05", note: "Written", st: hr() })).toBe(before);
    s = run(s, { type: "verifyorders-consent", orderId: id, date: D,
      note: "Written", st: hr() });
    expect(run(s, { type: "verifyorders-consent", orderId: id, date: D,
      note: "Again", st: hr() })).toBe(s);
  });
});

describe("sending", () => {
  it("is refused until every document is received", () => {
    let s = run(VERIFYLINK_INITIAL, { type: "verifyorders-open", subject,
      st: hr() });
    const id = orderOf(s).id;
    s = run(s, { type: "verifyorders-consent", orderId: id, date: D,
      note: "Written consent on file", st: hr() });
    s = run(s, { type: "verifyorders-checks", orderId: id, checks: [...ALL],
      st: hr() });
    for (const check of ALL) {
      s = run(s, { type: "verifyorders-doc", orderId: id, check,
        step: "requested", st: hr() });
    }
    for (const check of ["identity", "employment"] as const) {
      s = run(s, { type: "verifyorders-doc", orderId: id, check,
        step: "received", st: hr() });
    }
    const refused = run(s, { type: "verifyorders-send", orderId: id,
      st: hr() });
    expect(refused).toBe(s);
    s = run(s, { type: "verifyorders-doc", orderId: id, check: "education",
      step: "received", st: hr() });
    const sent = run(s, { type: "verifyorders-send", orderId: id, st: hr() });
    expect(orderOf(sent).sent).toMatchObject({ by: "emp-001", on: D });
  });
});

describe("status by the demo date", () => {
  it("moves from requested to in progress to result ready", () => {
    const { s: sent0, id } = readyToSend();
    const s = run(sent0, { type: "verifyorders-send", orderId: id,
      st: hr(D) });
    const o = orderOf(s);
    expect(statusOf(o, D)).toBe("requested");
    expect(statusOf(o, "2026-12-02")).toBe("progress");
    expect(statusOf(o, "2026-12-03")).toBe("ready");
  });

  it("collects results only when the result is ready", () => {
    const { s: sent0, id } = readyToSend();
    const s = run(sent0, { type: "verifyorders-send", orderId: id,
      st: hr(D) });
    const early = run(s, { type: "verifyorders-collect", orderId: id,
      st: hr("2026-12-02") });
    expect(early).toBe(s);
    const got = run(s, { type: "verifyorders-collect", orderId: id,
      st: hr("2026-12-03") });
    const rows = orderOf(got).collected?.rows ?? [];
    expect(rows.map((r) => r.check)).toEqual([...ALL]);
    expect(rows.every((r) => ["clear", "review", "none"]
      .includes(r.outcome))).toBe(true);
    expect(statusOf(orderOf(got), "2026-12-03")).toBe("decision");
  });
});

describe("decision and close", () => {
  it("records a hold with a reason and closes the order", () => {
    const { s: sent0, id } = readyToSend();
    let s = run(sent0, { type: "verifyorders-send", orderId: id,
      st: hr(D) });
    s = run(s, { type: "verifyorders-collect", orderId: id,
      st: hr("2026-12-03") });
    const noWhy = run(s, { type: "verifyorders-decide", orderId: id,
      verdict: "hold", reason: " ", st: hr("2026-12-03") });
    expect(noWhy).toBe(s);
    s = run(s, { type: "verifyorders-decide", orderId: id,
      verdict: "hold", reason: "Dates do not agree.",
      st: hr("2026-12-03") });
    expect(orderOf(s).decision).toMatchObject({ verdict: "hold",
      reason: "Dates do not agree.", by: "emp-001" });
    expect(statusOf(orderOf(s), "2026-12-03")).toBe("held");
    const more = run(s, { type: "verifyorders-checks", orderId: id,
      checks: ["identity"], st: hr("2026-12-03") });
    expect(more).toBe(s);
  });

  it("records a clear decision, with a reason only if a result needs it",
    () => {
      const { s: sent0, id } = readyToSend();
      let s = run(sent0, { type: "verifyorders-send", orderId: id,
        st: hr(D) });
      s = run(s, { type: "verifyorders-collect", orderId: id,
        st: hr("2026-12-03") });
      const rows = orderOf(s).collected?.rows ?? [];
      const allClear = rows.every((r) => r.outcome === "clear");
      const r = run(s, { type: "verifyorders-decide", orderId: id,
        verdict: "clear", reason: "", st: hr("2026-12-03") });
      if (allClear) {
        expect(statusOf(orderOf(r), "2026-12-03")).toBe("cleared");
      } else {
        expect(r).toBe(s);
      }
    });
});

describe("undo", () => {
  it("takes back only the latest step of the order", () => {
    let { s, id } = readyToSend();
    s = run(s, { type: "verifyorders-undo", orderId: id, st: hr() });
    const o = orderOf(s);
    expect(o.docs.every((r) => r.requested !== null &&
      r.received === null)).toBe(false);
    expect(o.docs.at(-1)?.received).toBeNull();
    expect(o.docs[0]?.received).not.toBeNull();
    expect(o.consent).not.toBeNull();
    s = run(s, { type: "verifyorders-undo", orderId: id, st: hr() });
    expect(orderOf(s).checks.length).toBe(3);
  });

  it("reopens a decided order when its decision is taken back", () => {
    const { s: sent0, id } = readyToSend();
    let s = run(sent0, { type: "verifyorders-send", orderId: id,
      st: hr(D) });
    s = run(s, { type: "verifyorders-collect", orderId: id,
      st: hr("2026-12-03") });
    s = run(s, { type: "verifyorders-decide", orderId: id,
      verdict: "hold", reason: "Hold", st: hr("2026-12-03") });
    s = run(s, { type: "verifyorders-undo", orderId: id,
      st: hr("2026-12-03") });
    expect(orderOf(s).decision).toBeNull();
    expect(statusOf(orderOf(s), "2026-12-03")).toBe("decision");
  });

  it("does nothing when the order has no live step", () => {
    const s = run(VERIFYLINK_INITIAL, { type: "verifyorders-undo",
      orderId: "vo-9", st: hr() });
    expect(s).toBe(VERIFYLINK_INITIAL);
  });
});

describe("one open order per person", () => {
  it("refuses a second order while one is open", () => {
    const s = run(VERIFYLINK_INITIAL, { type: "verifyorders-open",
      subject, st: hr() });
    expect(run(s, { type: "verifyorders-open", subject, st: hr() })).toBe(s);
  });
});

describe("only HR takes a step", () => {
  const roles: Role[] = ["gm", "manager", "employee", "it"];
  for (const role of roles) {
    it(`refuses an open from ${role}`, () => {
      const st: Stamp = { by: "emp-002", role, on: D };
      expect(run(VERIFYLINK_INITIAL, { type: "verifyorders-open", subject,
        st })).toBe(VERIFYLINK_INITIAL);
    });
  }
});

describe("access: HR sees the orders, no other role does", () => {
  const { s } = readyToSend();
  const fold = foldOrders(s.verifyLinkLog);
  it("HR sees the order", () => {
    expect(ordersFor("hr", fold)).toHaveLength(1);
  });
  it("the General manager sees nothing", () => {
    expect(ordersFor("gm", fold)).toEqual([]);
  });
  it("a hiring manager sees nothing", () => {
    expect(ordersFor("manager", fold)).toEqual([]);
  });
  it("an interviewer (no role of its own; a staff member) sees nothing",
    () => {
      expect(ordersFor("employee", fold)).toEqual([]);
    });
  it("an employee sees nothing", () => {
    expect(ordersFor("employee", fold)).toEqual([]);
  });
  it("IT sees nothing", () => {
    expect(ordersFor("it", fold)).toEqual([]);
  });
});

describe("dates and the provider label", () => {
  it("counts days without a Date", () => {
    expect(daysBefore("2026-03-01", 1)).toBe("2026-02-28");
    expect(daysBefore("2026-12-01", -2)).toBe("2026-12-03");
    expect(dayDiff("2026-12-03", "2026-12-01")).toBe(2);
    expect(isRealDate("2026-02-30")).toBe(false);
    expect(isRealDate("2028-02-29")).toBe(true);
  });
  it("names the labelled Demo connector", () => {
    expect(PROVIDER_NAME).toBe("Demo provider (Demo connector)");
  });
});

describe("audit", () => {
  it("writes one line per step and names no person or note", () => {
    const lines: { action: string; summary: string }[] = [];
    const make = (action: string, _area: unknown, _subject: unknown,
      summary: string) => {
      const line = { action, summary };
      lines.push(line);
      return line;
    };
    const c = { s: {} as never, d: {} as never, make: make as never,
      who: "Ahmed" };
    const a: VerifyLinkAction = { type: "verifyorders-consent",
      orderId: "vo-1", date: D, note: "Written", st: hr() };
    verifyLinkAudit(a, c as never);
    expect(lines[0]?.action).toBe("people.verifylink-consent");
    expect(lines[0]?.summary).not.toContain("Written");
  });
});

describe("the hiring switch gates the reducer", () => {
  it("changes nothing while the switch is off", () => {
    mirrorHireplus({ ...HIREPLUS_OFF });
    try {
      expect(run(VERIFYLINK_INITIAL, { type: "verifyorders-open", subject,
        st: hr() })).toBe(VERIFYLINK_INITIAL);
    } finally {
      mirrorHireplus({ ...HIREPLUS_OFF, verifylink: true });
    }
  });
});
