import { describe, expect, it } from "vitest";
import { approvalItems } from "../../src/demo/approvals";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { itemHref, ITEM_TYPES, parseItem } from "../../src/item/href";
import { trailOf } from "../../src/item/history";
import { ownerSpec } from "../../src/item/owners";
import { resolveItem } from "../../src/item/resolve";
import { draftFor, sendStep, stepsFor, suggestion }
  from "../../src/item/steps";
import { inboxNotes } from "../../src/home/inbox/model";
import { expiryFeed, governmentLetters } from
  "../../src/people/expiry/model";

const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];
const d = buildDemoData();
const as = (role: Role): DemoState => ({ ...INITIAL, role });
const BANNED = /\b(compliant|approved|certified|guaranteed|Keka)\b/i;

/** One id per type that the demo's data really has. */
function ids(s: DemoState): [(typeof ITEM_TYPES)[number], string][] {
  const a = approvalItems(d, s);
  return [
    ...d.issues().filter((i) => i.kind === "issue").map((i): [never,
      string] => ["pay-issue" as never, i.id]),
    ...a.map((x): [never, string] => ["decision" as never, x.id]),
    ...expiryFeed(d, s).slice(0, 6).map((x): [never, string] =>
      ["expiry" as never, x.id]),
    ...governmentLetters(d, s).map((x): [never, string] =>
      ["gov-letter" as never, x.id]),
    ...d.expiry.waiting().map((x): [never, string] =>
      ["request" as never, x.id]),
    ...d.checks.anomalies([]).findings.map((x): [never, string] =>
      ["anomaly" as never, x.id]),
    ...inboxNotes(d, s).map((x): [never, string] =>
      ["notification" as never, x.id]),
    ...a.filter((x) => x.kind === "leave").map((x): [never, string] =>
      ["leave" as never, x.subjectId ?? x.id]),
    ...a.filter((x) => x.kind === "expense").map((x): [never, string] =>
      ["expense" as never, x.subjectId ?? x.id]),
    ...a.filter((x) => x.kind === "overtime").map((x): [never, string] =>
      ["overtime" as never, x.id]),
  ];
}

describe("item page", () => {
  it("links-round-trip", () => {
    for (const t of ITEM_TYPES) {
      const h = itemHref(t, "a:b/c");
      expect(parseItem(h.replace("#/item/", "").split("/")
        .map(decodeURIComponent))?.type).toBe(t);
    }
  });

  it("every-item-resolves-for-hr-and-never-throws-for-any-role", () => {
    for (const role of ROLES) {
      const s = as(role);
      for (const [type, id] of ids(as("hr"))) {
        const r = resolveItem({ d, s, time: null }, type, id);
        if (role === "hr") expect(r.status, `${type} ${id}`).toBe("ok");
      }
    }
  });

  it("it-sees-no-pay-and-no-papers", () => {
    const s = as("it");
    for (const [type, id] of ids(as("hr"))) {
      const r = resolveItem({ d, s, time: null }, type, id);
      if (r.status === "ok") {
        expect(r.model.pay, `${type} ${id}`).toBe(false);
        expect(["pay-issue", "expiry", "anomaly", "gov-letter"])
          .not.toContain(r.model.type);
      }
    }
  });

  it("an-employee-cannot-open-someone-elses-papers", () => {
    const s = as("employee");
    const me = d.people.personas().employeeId;
    const other = expiryFeed(d, s).find((x) => x.employeeId !== me);
    expect(resolveItem({ d, s, time: null }, "expiry", other!.id).status)
      .toBe("denied");
  });

  it("the-gm-is-informed-of-a-visa-and-hr-owns-it", () => {
    const visa = expiryFeed(d, as("hr")).find((x) =>
      x.kind === "residence-visa")!;
    const r = resolveItem({ d, s: as("gm"), time: null }, "expiry",
      visa.id);
    expect(r.status).toBe("ok");
    if (r.status !== "ok") return;
    const o = ownerSpec(d, r.model.ownerKey);
    expect(o.owner).toBe("hr");
    expect(o.informed).toContain("gm");
  });

  it("every-owner-row-round-trips", () => {
    for (const row of d.signing.owners) {
      const o = ownerSpec(d, row.item);
      expect([o.owner, o.informed, o.slaDays]).toEqual([row.owner,
        row.informed, row.slaDays]);
    }
    for (const row of d.signing.table) {
      expect(ownerSpec(d, row.type).owner).toBe(row.owner);
    }
  });

  it("words-carry-no-claims-for-any-role", () => {
    for (const role of ROLES) {
      const s = as(role);
      for (const [type, id] of ids(as("hr"))) {
        const r = resolveItem({ d, s, time: null }, type, id);
        if (r.status !== "ok") continue;
        const m = r.model;
        expect([m.title, m.what, m.why, m.stateWord, ...m.how]
          .filter((x) => BANNED.test(x)), `${type} ${id}`).toEqual([]);
      }
    }
  });

  it("steps-are-drafted-sent-and-written-to-the-trail", () => {
    const s = as("gm");
    const visa = expiryFeed(d, s).find((x) => x.kind === "residence-visa")!;
    const r = resolveItem({ d, s, time: null }, "expiry", visa.id);
    if (r.status !== "ok") throw new Error("not ok");
    const sug = suggestion(d, s, r.model);
    expect(sug?.to).toBe(d.people.personas().hrId);
    expect(sug?.draft.text).toContain("Reminder");
    expect(stepsFor(d, s, r.model)).toContain("note");
    expect(draftFor(d, s, r.model, "escalate").to).toEqual([]);
    let n = s;
    for (const a of sendStep(d, s, r.model, "remind", sug!.to,
      sug!.draft.text)) n = reduce(n, a);
    expect(n.chatSent.at(-1)?.text).toBe(sug!.draft.text);
    expect(n.auditAdded.at(-1)?.action).toBe("item.reminded");
    expect(n.auditAdded.at(-1)?.subject.id).toBe(visa.id);
    expect(trailOf(r.model, [])).toEqual([]);
  });

  it("the-chairman-gets-no-steps", () => {
    const s = { ...as("gm"), readOnly: true };
    const visa = expiryFeed(d, s)[0]!;
    const r = resolveItem({ d, s, time: null }, "expiry", visa.id);
    if (r.status !== "ok") throw new Error("not ok");
    expect(stepsFor(d, s, r.model)).toEqual([]);
    expect(suggestion(d, s, r.model)).toBeNull();
  });
});
