import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildItemsData } from "../../src/demo/data/items";
import { figures } from "../../src/demo/figures";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { parseHash } from "../../src/demo/route";
import { issueItemId } from "../../src/item/ids";
import { itemHref, itemOf, ITEM_TYPES } from "../../src/item/link";
import { itemView, mayView, type ItemCtx } from "../../src/item/model";
import { inboxNotes, inboxNotices, inboxTasks }
  from "../../src/home/inbox/model";
import type { Role } from "../../src/demo/state";
import { findMoney } from "../../src/ui/moneyScan";

const src = buildDemoSource();
const base = src.at({});
const items = buildItemsData();
const ctx = (s: DemoState): ItemCtx => ({ d: src.at(s.ibans), base, s,
  items });

function run(s: DemoState, a: Action): DemoState {
  const next = reduce(s, a);
  const e = next === s ? null : auditFor(a, s, src.at(s.ibans));
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
}

describe("item links", () => {
  it("round-trips every type through the hash", () => {
    for (const type of ITEM_TYPES) {
      const href = itemHref(type, "SIF:51/x");
      const r = parseHash(href);
      expect(r.section).toBe("item");
      expect(itemOf(r.rest)).toEqual({ type, id: "SIF:51/x" });
    }
  });
});

describe("the item page model", () => {
  const hr: DemoState = { ...INITIAL, role: "hr" };
  it("opens every pay-run issue with why, fix and owner", () => {
    for (const i of base.issues().filter((x) => x.kind === "issue")) {
      const v = itemView("pay-issue", i.id, ctx(hr));
      expect(v, i.id).not.toBeNull();
      expect(v!.why.length).toBeGreaterThan(10);
      expect(v!.owner.length).toBeGreaterThan(0);
      expect(v!.history.length).toBeGreaterThan(0);
    }
  });

  it("routes a pay-run issue to HR and tells the GM", () => {
    const i = base.issues().find((x) => x.code === "SIF_HELD_NO_IBAN")!;
    const v = itemView("pay-issue", issueItemId(i), ctx(hr))!;
    expect(v.owner.map((o) => o.role)).toEqual(["hr"]);
    expect(v.informed.map((o) => o.role)).toEqual(["gm"]);
    expect(v.status.word).toBe("Stops pay");
    expect(v.actions[0]?.kind).toBe("enter-iban");
  });

  it("keeps the page after the fix, with the fix in its history", () => {
    const i = base.issues().find((x) => x.code === "SIF_HELD_NO_IBAN")!;
    const s = run(hr, { type: "iban", employeeId: i.employeeId!,
      value: src.bankLetterIban(i.employeeId!) });
    const v = itemView("pay-issue", issueItemId(i), ctx(s))!;
    expect(v.status.word).toBe("Fixed");
    expect(v.history.some((h) => /saved a bank account/.test(h.text)))
      .toBe(true);
  });

  it("writes a next step to the history and the trail", () => {
    const i = base.issues().find((x) => x.code === "IBAN_CHECKSUM")!;
    const id = issueItemId(i);
    const s = run(hr, { type: "item-step", draft: { item: { type:
      "pay-issue", id }, kind: "remind", toId: i.employeeId, byId:
      "emp-028", due: "2026-10-29", text: "Bank letter, please",
    on: "2026-10-27", personId: i.employeeId, label: i.title.en } });
    const v = itemView("pay-issue", id, ctx(s))!;
    expect(v.history.at(-1)).toMatchObject({ due: "2026-10-29",
      detail: "Bank letter, please" });
    expect(s.auditAdded.at(-1)!.action).toBe("item.reminder-sent");
  });

  it("canonicalises one root per thing", () => {
    const doc = base.issues().find((x) => x.code === "DOCUMENT_EXPIRING")!;
    expect(itemView("pay-issue", doc.id, ctx(hr))!.type).toBe("expiry");
    expect(itemView("document", doc.subjectId!, ctx(hr))!.type)
      .toBe("expiry");
    expect(itemView("notification", "note-hr-4", ctx(hr))!.type)
      .toBe("pay-issue");
  });

  it("never shows pay to IT; the employee sees only their own", () => {
    const i = base.issues().find((x) => x.code === "SIF_HELD_NO_IBAN")!;
    const it: DemoState = { ...INITIAL, role: "it" };
    const v = itemView("pay-issue", issueItemId(i), ctx(it))!;
    expect(mayView(v, "it", ctx(it))).toBe(false);
    expect(mayView(v, "gm", ctx(it))).toBe(true);
    const emp: DemoState = { ...INITIAL, role: "employee" };
    expect(mayView(v, "employee", ctx(emp))).toBe(false);
  });

  it("changes no headline figure by being opened", () => {
    const before = figures(base, hr);
    for (const i of base.issues()) itemView("pay-issue", i.id, ctx(hr));
    expect(figures(base, hr)).toEqual(before);
  });

  it("gives a page to a decision, a task and an unknown id", () => {
    expect(itemView("decision", "ap-004", ctx(hr))?.title)
      .toMatch(/Taxi/);
    expect(itemView("letter", "nope", ctx(hr))).toBeNull();
  });

  it("opens a leave decision as the leave, owned by the approver", () => {
    const v = itemView("decision", "ap-002", ctx(hr))!;
    expect(v.type).toBe("leave");
    expect(v.owner[0]!.personId).toBe("emp-016");
    const mgr: DemoState = { ...INITIAL, role: "manager" };
    const m = itemView("decision", "ap-002", ctx(mgr))!;
    expect(mayView(m, "manager", ctx(mgr))).toBe(true);
    expect(m.actions[0]?.kind).toBe("decide");
  });

  it("opens an anomaly finding and records its mark", () => {
    const f = base.checks.anomalies([]).findings[0]!;
    let s = run(hr, { type: "check-mark", id: f.id,
      employeeId: f.employeeId, note: { mark: "reviewed", by: "emp-028",
        role: "hr", on: "2026-10-27" } });
    const v = itemView("anomaly", f.id, ctx(s))!;
    expect(v.status.word).toBe("Reviewed");
    expect(v.history.some((h) => /marked a check/.test(h.text)))
      .toBe(true);
    s = { ...s, role: "it" };
    expect(mayView(v, "it", ctx(s))).toBe(false);
  });

  it("opens a help desk ticket and an access request as requests", () => {
    const tk = base.requests.tickets()[0]!;
    const v = itemView("request", tk.id, ctx(hr))!;
    expect(v.owner.map((o) => o.role)).toEqual(["hr"]);
    expect(v.history.length).toBeGreaterThan(0);
    const ac = base.requests.accessRequests()[0];
    if (ac !== undefined) {
      expect(itemView("request", ac.id, ctx(hr))!.owner[0]!.role)
        .toBe("it");
    }
  });

  it("opens every task, notification and notice of every role", () => {
    const roles: Role[] = ["hr", "gm", "manager", "employee", "it"];
    for (const role of roles) {
      const s: DemoState = { ...INITIAL, role };
      const refs = [
        ...inboxTasks(base, s).map((x) => ["task", x.id] as const),
        ...inboxNotes(base, s).map((x) => ["notification", x.id] as const),
        ...inboxNotices(base, s).map((x) =>
          ["notification", x.id] as const)];
      for (const [type, id] of refs) {
        const v = itemView(type, id, ctx(s));
        expect(v, `${role} ${type} ${id}`).not.toBeNull();
        expect(mayView(v!, role, ctx(s), { type, id }),
          `${role} ${type} ${id}`).toBe(true);
      }
    }
  });

  it("keeps a renewal on its expiry, not in earlier occurrences", () => {
    const doc = base.issues().find((x) => x.code === "DOCUMENT_EXPIRING")!;
    const s = run(hr, { type: "resolve", id: doc.id, how: "renewal" });
    const v = itemView("expiry", doc.subjectId!, ctx(s))!;
    expect(v.history.some((h) => /started the renewal/.test(h.text)))
      .toBe(true);
    expect(v.previous.some((h) => /started the renewal/.test(h.text)))
      .toBe(false);
    expect(v.solvedBefore ?? "").not.toMatch(/Jose|Reyes/);
  });

  it("shows no amount in History to IT or a manager", () => {
    for (const role of ["it", "manager"] as const) {
      const s: DemoState = { ...INITIAL, role };
      for (const t of inboxTasks(base, s)) {
        const v = itemView("task", t.id, ctx(s))!;
        const text = [...v.history, ...v.previous].map((h) => h.text)
          .join(" ");
        expect(findMoney(text), `${role} ${t.id}`).toEqual([]);
      }
    }
  });
});
