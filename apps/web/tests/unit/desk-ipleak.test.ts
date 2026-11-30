import { describe, expect, it } from "vitest";
import { ACCESS_SYSTEMS } from "../../src/desk/data";
import { ipleakDoc } from "../../src/desk/ipleak/doc";
import { forViewer, handoverDue, IDEA, isOpen, leaversOf, mayMark,
  mayOpen, stepIds, totals } from "../../src/desk/ipleak/model";
import page from "../../src/desk/ipleak/page";
import { KEEP_DAYS, LOG_SYSTEMS, PLAN } from "../../src/desk/ipleak/seed";
import { AR, EN, sayIn } from "../../src/desk/ipleak/words";
import { viewerOf } from "../../src/desk/ctx";
import { resolveItem } from "../../src/item/resolve";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { ctx, d, log, start, t } from "../helpers/desk";

const mark = (s: ReturnType<typeof start>, emp: string, step: string) =>
  log(s, { idea: IDEA, kind: "ip-step", ref: emp, data: { step } });

const one = (s = start("hr")) =>
  leaversOf(ctx(s), s).find((x) => x.employeeId === "emp-014")!;

describe("leaver checklist for company information", () => {
  it("lists the leaver with every step open and past due", () => {
    const x = one();
    expect(x.name).toBe("James Whitfield");
    expect(x.stage).toBe("left");
    const n = 2 + ACCESS_SYSTEMS.length + 2 + LOG_SYSTEMS.length;
    expect(x.steps.length).toBe(n);
    expect(x.open).toBe(n);
    expect(x.late).toBe(n);
  });
  it("due dates are the last working day plus the plan's days", () => {
    const x = one();
    expect(x.lastDay).toBe("2026-10-15");
    const due = (id: string) => x.steps.find((y) => y.id === id)!.due;
    expect(due("revoke.mail")).toBe("2026-10-15");
    expect(due("contract")).toBe("2026-10-08");
    expect(due("handover")).toBe("2026-10-08");
    expect(due("rotate")).toBe("2026-10-16");
    expect(due("logcheck.vpn")).toBe("2026-10-18");
    expect(PLAN.map((p) => p.offset).sort((a, b) => a - b))
      .toEqual([-7, -7, 0, 0, 1, 3]);
  });
  it("a marked step is done with its day and moves the counts", () => {
    const s = mark(start("hr"), "emp-014", "revoke.vpn");
    const x = one(s);
    const y = x.steps.find((q) => q.id === "revoke.vpn")!;
    expect(y.done?.on).toBe("2026-10-27");
    expect(isOpen(y)).toBe(false);
    expect(x.open).toBe(x.steps.length - 1);
    expect(totals([x]).clear).toBe(0);
  });
  it("a system closed in the access review counts as closed here", () => {
    const s = log(start("hr"), { idea: "desk-access", kind: "access-close",
      ref: "emp-014", data: { system: "mail" } });
    const y = one(s).steps.find((q) => q.id === "revoke.mail")!;
    expect(y.viaAccess).toBe(true);
    expect(isOpen(y)).toBe(false);
  });
  it("every step marked clears the leaver", () => {
    let s = start("hr");
    for (const { id } of stepIds()) s = mark(s, "emp-014", id);
    const x = one(s);
    expect(x.open).toBe(0);
    expect(x.late).toBe(0);
    expect(totals([x]).clear).toBe(1);
  });
  it("the handover task is due a week before the last day, not past", () => {
    expect(handoverDue(one(), "2026-10-27")).toBe("2026-10-27");
  });
  it("opens for HR, the General manager and IT, not others", () => {
    for (const r of ["hr", "gm", "it"] as const) {
      expect(mayOpen(viewerOf(d, start(r))), r).toBe(true);
    }
    for (const r of ["manager", "employee"] as const) {
      expect(mayOpen(viewerOf(d, start(r))), r).toBe(false);
    }
    expect(mayOpen(viewerOf(d, { ...start("hr"), readOnly: true })))
      .toBe(false);
  });
  it("IT sees the system steps only, no contract and no handover", () => {
    const v = viewerOf(d, start("it"));
    const seen = forViewer(leaversOf(ctx(start("it")), start("it")), v);
    const kinds = new Set(seen[0]!.steps.map((y) => y.kind));
    expect(kinds.has("contract")).toBe(false);
    expect(kinds.has("handover")).toBe(false);
    expect(kinds.has("revoke") && kinds.has("rotate")).toBe(true);
    expect(seen[0]!.contractHref).toBeNull();
    expect(mayMark(v, "handover")).toBe(false);
    expect(mayMark(viewerOf(d, start("hr")), "handover")).toBe(true);
  });
  it("is an item for HR and the General manager, not IT", () => {
    const open = (role: "hr" | "gm" | "manager" | "employee" | "it")
      : string => resolveItem({ d, s: start(role), time: t }, "desk",
      "ip-leak.emp-014").status;
    expect(open("hr")).toBe("ok");
    expect(open("gm")).toBe("ok");
    expect(open("it")).not.toBe("ok");
    expect(open("employee")).not.toBe("ok");
  });
  it("audit verbs name no person, account or note", () => {
    for (const v of Object.values(page.verbs)) {
      expect(v).not.toMatch(/emp-|@|AED|\d/);
    }
    expect(Object.keys(page.verbs).sort()).toEqual(["ip-handover",
      "ip-step"]);
  });
  it("the file lists steps and dates, no pay, no personal account", () => {
    const s = mark(start("hr"), "emp-014", "revoke.vpn");
    const doc = ipleakDoc(leaversOf(ctx(s), s), d.people.asOf);
    const csv = csvOfSheets(sheetsFor(doc, undefined));
    expect(csv).toContain("Close access to Remote access (VPN)");
    expect(csv).toContain("Done 27 October 2026");
    expect(JSON.stringify(doc)).not.toMatch(/AED|salary|settlement/i);
  });
  it("names company systems only and keeps 90 days", () => {
    expect(JSON.stringify(ACCESS_SYSTEMS))
      .not.toMatch(/personal|private|whatsapp|gmail|social/i);
    expect(KEEP_DAYS).toBe(90);
  });
  it("words: Arabic has every English key, same placeholders", () => {
    const ph = (x: string) => (x.match(/\{\w+\}/g) ?? []).sort().join();
    for (const k of Object.keys(EN)) {
      expect(AR[k], k).toBeDefined();
      expect(ph(AR[k]!), k).toBe(ph(EN[k]!));
    }
    expect(Object.keys(AR).length).toBe(Object.keys(EN).length);
    expect(JSON.stringify([EN, AR])).not.toMatch(/approved/i);
    for (const x of ACCESS_SYSTEMS) {
      expect(EN[`sys.${x.id}`], x.id).toBe(x.name);
    }
    expect(sayIn("ar")("step.due", { on: "x" })).toContain("x");
  });
});
