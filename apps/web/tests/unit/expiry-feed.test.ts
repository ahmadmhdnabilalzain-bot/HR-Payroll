import { describe, expect, it } from "vitest";
import { openApprovals } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { ALL_AREAS } from "../../src/nav/areas";
import { mayOpen } from "../../src/nav/registry";
import { isDecision } from "../../src/nav/short";
import { findMoney } from "../../src/ui/moneyScan";
import {
  expiryCounts,
  expiryFeed,
  expiryFor,
  governmentLetterCounts,
  governmentLetters,
  hrHandling,
  renewalDraft,
  urgentCount,
  waitingOnHr,
} from "../../src/people/expiry/model";
import { expiryRows } from "../../src/people/verify/model";

const data = buildDemoData();
const at = (role: Role): DemoState => ({ ...INITIAL, role });
const area = (id: string) => {
  const a = ALL_AREAS.find((x) => x.id === id);
  if (a === undefined) throw new Error(`no area ${id}`);
  return a;
};

describe("one expiry feed: every surface agrees", () => {
  const feed = data.expiry.feed();
  const people = feed.filter((r) => r.employeeId !== null);
  const c = expiryCounts(data);

  it("documents() is the feed's people rows", () => {
    expect(data.documents().map((d) => d.id))
      .toEqual(people.map((r) => r.id));
  });

  it("Home, People and the panel count the same 30-day rows", () => {
    const home = data.documents().filter((d) => d.daysLeft <= 30).length;
    const panel = area("people.expiring").count?.({ data,
      state: at("hr") });
    const company = feed.filter((r) => r.employeeId === null &&
      r.daysLeft <= 30).length;
    // The panel and the badge count the person rows and the company's.
    expect(panel).toBe(home + company);
    expect(urgentCount(c)).toBe(home + company);
  });

  it("the report, the expiry list and the screen list the same", () => {
    expect(expiryFeed(data, at("hr")).map((r) => r.id))
      .toEqual(feed.map((r) => r.id));
    const list = expiryRows(data, at("hr"), "en")
      .filter((r) => r.via === "On file").map((r) => r.id);
    expect(list).toEqual(people.map((r) => r.id));
    expect(c.total).toBe(feed.filter((r) => r.bucket !== "later").length);
  });

  it("the insurance register's expired cover is the feed's", () => {
    const gone = data.safety.cover().filter((r) => r.status === "expired");
    expect(gone.length).toBe(c.byKind["medical-insurance"].expired);
    expect(gone.length).toBeGreaterThan(0);
  });

  it("shows no amount (the hide-amounts scan finds nothing)", () => {
    const text = JSON.stringify([feed, governmentLetters(data, at("hr")),
      waitingOnHr(data, at("hr"))]);
    expect([...findMoney(text)]).toEqual([]);
  });

  it("shows no full ID number anywhere", () => {
    for (const r of feed) expect(r.numberMasked).toMatch(/\*/);
    expect(JSON.stringify(feed)).not.toMatch(/784\d{12}/);
  });

  it("an employee or IT sees only their own papers", () => {
    for (const role of ["employee", "it", "manager"] as const) {
      const mine = expiryFor(data, at(role));
      expect(new Set(mine.map((r) => r.employeeId)).size).toBe(1);
    }
    expect(expiryFor(data, at("hr"))).toHaveLength(feed.length);
  });
});

describe("needs action, never a decision", () => {
  it("leaves the headline and Waiting for a decision as they were", () => {
    const hr = at("hr");
    const before = openApprovals(data, hr).length;
    const row = data.expiry.feed().find((r) => r.bucket === "expired")!;
    let s = reduce(hr, { type: "expiry-renew",
      draft: renewalDraft(data, hr, row) });
    s = reduce(s, { type: "gov-status", id: "gl-001", status: "replied" });
    expect(openApprovals(data, s).length).toBe(before);
    expect(data.headline().approvalsPending).toBe(4);
    for (const id of ["people.gov-letters", "people.waiting-hr",
      "me.papers-expiring"]) {
      expect(area(id).count, id).toBeUndefined();
    }
    expect(isDecision(area("people.expiring"))).toBe(false);
  });

  it("start renewal records a task, tells the holder, audits, undoes", () => {
    const hr = at("hr");
    const row = data.expiry.feed().find((r) => r.id === "doc-002")!;
    const a = { type: "expiry-renew" as const,
      draft: renewalDraft(data, hr, row) };
    const s = reduce(hr, a);
    expect(s.renewals["doc-002"]?.notifiedId).toBe(row.employeeId);
    expect(s.renewals["doc-002"]?.taskId).toBe("renewal-task-1");
    expect(auditFor(a, hr, data)?.action).toBe("people.renewal-started");
    // The holder sees it on their own papers.
    const asHolder = { ...s, role: "employee" as const };
    const own = expiryFor(data, asHolder).find((r) => r.id === "doc-001");
    const holder = reduce(asHolder, { type: "expiry-renew",
      draft: renewalDraft(data, hr, data.expiry.feed()
        .find((r) => r.id === "doc-001")!) });
    expect(own?.renewal).toBeNull();
    expect(expiryFor(data, holder).find((r) => r.id === "doc-001")
      ?.renewal?.notifiedId).toBe("emp-017");
    const back = reduce(s, { type: "expiry-unrenew", rowId: "doc-002" });
    expect(back.renewals).toEqual({});
  });
});

describe("government letters", () => {
  it("overdue first, counts follow the store", () => {
    const hr = at("hr");
    const rows = governmentLetters(data, hr);
    expect(rows[0]!.overdue).toBe(true);
    expect(governmentLetterCounts(data, hr).open).toBe(4);
    const s = reduce(hr, { type: "gov-status", id: rows[0]!.id,
      status: "replied" });
    expect(governmentLetterCounts(data, s).open).toBe(3);
    expect(governmentLetterCounts(data, s).overdue).toBe(0);
    const c = reduce(s, { type: "gov-comment", draft: { letterId: "gl-002",
      text: "Pulled the summary.", by: "emp-028", role: "hr",
      on: "2026-10-27" } });
    const l = governmentLetters(data, c).find((x) => x.id === "gl-002")!;
    expect(l.comments.at(-1)?.isNew).toBe(true);
  });
});

describe("waiting on HR", () => {
  it("starts as the data's queue", () => {
    expect(waitingOnHr(data, at("hr")).map((r) => r.id).sort())
      .toEqual(data.expiry.waiting().map((r) => r.id).sort());
  });

  it("the GM sees one figure", () => {
    const gm = at("gm");
    expect(hrHandling(data, gm)).toBe(urgentCount(expiryCounts(data)) +
      governmentLetterCounts(data, gm).open + waitingOnHr(data, gm).length);
  });
});

describe("routes", () => {
  const route = (screen: string) =>
    ({ section: "people" as const, rest: ["papers", screen] });
  it("opens for the right roles", () => {
    for (const role of ["hr", "gm", "manager", "employee", "it"] as const) {
      expect(mayOpen(role, route("expiring")), role).toBe(true);
      const hrOnly = role === "hr" || role === "gm";
      expect(mayOpen(role, route("gov-letters")), role).toBe(hrOnly);
      expect(mayOpen(role, route("waiting")), role).toBe(hrOnly);
    }
  });
});
