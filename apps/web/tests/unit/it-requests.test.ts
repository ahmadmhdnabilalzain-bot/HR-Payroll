import { describe, expect, it } from "vitest";
import { stepsFor } from "../../src/asks/model";
import { auditFor } from "../../src/demo/audit-actions";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoData } from "../../src/demo/data/adapter";
import type { ItDraft } from "../../src/demo/it-state";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import {
  assetsOf,
  forItCount,
  itNotes,
  itRowById,
  itRows,
  lowStock,
  reminderOn,
  replacements,
  stockRows,
} from "../../src/it/model";
import { byType, reportPdf, reportRows, STEPS_AFTER, STEPS_BEFORE }
  from "../../src/it/report";
import { withViewer } from "../../src/pdf";

const d = buildDemoData();
const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const id = (role: Role): string => personFor(d, role);
const on = d.signing.asOf;

/** The employee sends an IT request; the chain reads its cost. */
function send(s0: DemoState, type: string, choices: Record<string, string>)
  : DemoState {
  const s = as(s0, "employee");
  const me = id("employee");
  const cost = type === "it-equipment" ? d.it.costOf(choices) : 0n;
  const ch = d.signing.chain(type as never, me, stepsFor(d, s,
    type as never), cost);
  return reduce(s, { type: "ask-new", draft: { templateId: `tpl-${type}`,
    name: d.signing.table.find((r) => r.type === type)!.label, body: "",
    letterhead: "plain", showsPay: false, type: type as never,
    employeeId: me, choices, addressee: "IT", chain: ch.steps,
    workingDays: ch.workingDays, sentOn: on, by: me,
    role: "employee" } });
}

const mark = (s: DemoState, role: Role, verdict: "signed" | "declined" =
  "signed"): DemoState => {
  const a = s.catAsks[0]!;
  const row = itRowById(d, s, a.id)!;
  return reduce(as(s, role), { type: "ask-mark", mark: { askId: a.id,
    order: row.progress.current!.order, verdict, by: id(role),
    name: "x", title: "", role, on, comment: null } });
};

const log = (s: DemoState, e: ItDraft): DemoState =>
  reduce(s, { type: "it-log", event: e });

const MON24 = { kind: "Monitor", model: "Vista 24-inch monitor" };
const MON27 = { kind: "Monitor", model: "Vista 27-inch monitor" };
const names = (s: DemoState): string[] =>
  s.catAsks[0]!.chain.map((c) => c.name);

describe("IT requests: who signs", () => {
  it("six types ride the same who-signs table", () => {
    const types = d.signing.table.filter((r) => r.group === "it")
      .map((r) => r.type);
    expect(types).toEqual(["it-equipment", "it-replace", "it-software",
      "it-access", "it-fault", "it-other"]);
    expect(d.signing.table.filter((r) => r.group === "it")
      .every((r) => r.owner === "it")).toBe(true);
  });

  it("a class A item goes straight to IT; above it the line manager signs",
    () => {
      expect(names(send(INITIAL, "it-equipment", MON24)))
        .toEqual(["Vikram Rao"]);
      expect(names(send(INITIAL, "it-equipment", MON27)))
        .toEqual(["Arjun Menon", "Vikram Rao"]);
    });

  it("a printer problem goes only to IT; access to a folder needs " +
    "the line manager", () => {
    expect(names(send(INITIAL, "it-fault", {}))).toEqual(["Vikram Rao"]);
    expect(names(send(INITIAL, "it-access", {})))
      .toEqual(["Arjun Menon", "Vikram Rao"]);
  });

  it("a Setup edit moves the cost class; requests sent keep their chain",
    () => {
      const sent = send(INITIAL, "it-equipment", MON27);
      const edited = reduce(sent, { type: "signing-edit", edit: { type:
        "it-equipment", steps: [{ role: "it", turnaroundDays: 3,
          onlyAbove: null }], by: id("hr"), on, what: "IT only" } });
      expect(names(edited)).toEqual(["Arjun Menon", "Vikram Rao"]);
      expect(names(send(edited, "it-equipment", MON27)))
        .toEqual(["Vikram Rao"]);
    });

  it("an IT chain must end with IT", () => {
    expect(d.signing.checkSteps("it-equipment", [{ role: "hr",
      turnaroundDays: 1, onlyAbove: null }], false)).toMatch(/ends with IT/);
  });
});

describe("IT requests: status, stock and assets", () => {
  it("waits for sign-off, then is ready to order, with stock reserved",
    () => {
      let s = send(INITIAL, "it-equipment", MON27);
      const a = s.catAsks[0]!.id;
      expect(itRowById(d, s, a)!.view).toBe("waiting-signoff");
      expect(itRowById(d, s, a)!.reserved).toBe(false);
      s = mark(s, "manager");
      const r = itRowById(d, s, a)!;
      expect(r.view).toBe("ready-to-order");
      expect(r.reserved).toBe(true);
      const row = stockRows(d, s).find((x) => x.itemId === "mon-27")!;
      expect(row.reserved).toBe(2);
      expect(row.inStock).toBe(6);
    });

  it("a device takes one off the shelf and makes the asset on the " +
    "employee; a low shelf raises a Home note for IT", () => {
    // Headsets: 9 in stock, reorder at 5; give out five.
    let s = INITIAL;
    for (let i = 0; i < 5; i++) {
      s = send(s, "it-equipment", { kind: "Headset",
        model: "Aria USB headset" });
      const ask = s.catAsks[0]!.id;
      s = log(s, { kind: "device", tag: `ZB-HDS-90${i}`, serial: `S${i}`,
        modelId: "hds-usb", auto: false, askId: ask, by: id("it"), on });
    }
    const row = stockRows(d, s).find((x) => x.itemId === "hds-usb")!;
    expect(row.inStock).toBe(4);
    expect(row.low).toBe(true);
    expect(lowStock(d, s).map((x) => x.itemId)).toContain("hds-usb");
    const notes = itNotes(d, as(s, "it")).map((n) => n.title);
    expect(notes).toContain("Low stock: Aria USB headset");
    expect(itNotes(d, as(s, "employee")).map((n) => n.title))
      .not.toContain("Low stock: Aria USB headset");
    expect(inboxNotes(d, as(s, "it")).map((n) => n.title))
      .toContain("Low stock: Aria USB headset");
    const held = assetsOf(d, s, id("employee")).map((a) => a.tag);
    expect(held).toContain("ZB-HDS-900");
    // Receiving stock clears the note.
    const back = log(s, { kind: "restock", modelId: "hds-usb", qty: 5,
      askId: "", by: id("it"), on });
    expect(lowStock(d, back).map((x) => x.itemId))
      .not.toContain("hds-usb");
  });

  it("a returned device leaves the person's list", () => {
    const tag = assetsOf(d, INITIAL, id("employee"))[0]!.tag;
    const s = log(INITIAL, { kind: "return", tag, askId: "",
      by: id("it"), on });
    expect(assetsOf(d, s, id("employee")).map((a) => a.tag))
      .not.toContain(tag);
  });

  it("an old laptop is offered for replacement", () => {
    const old = d.people.people().map((p) => replacements(d, INITIAL,
      p.id)).find((x) => x.length > 0);
    expect(old?.[0]?.model.kind).toBe("laptop");
    expect(old?.[0]?.years).toBeGreaterThanOrEqual(4);
  });

  it("the likely item follows what the person holds", () => {
    expect(d.it.suggest(3, []).kind).toBe("laptop");
    expect(d.it.suggest(3, ["laptop"]).kind).toBe("monitor");
    expect(d.it.suggest(8, ["laptop"]).modelId).toBe("mon-32");
  });

  it("a reminder falls due after the step's own time", () => {
    const s = send(INITIAL, "it-equipment", MON27);
    const r = itRowById(d, s, s.catAsks[0]!.id)!;
    expect(reminderOn(r)).toBe("2026-10-28");
  });
});

describe("IT requests: counters and pay", () => {
  it("For IT is its own count; Waiting for a decision stays 4", () => {
    const before = waitingCount(d, as(INITIAL, "hr"));
    expect(before).toBe(4);
    let s = send(INITIAL, "it-equipment", MON24);
    s = send(s, "it-fault", {});
    expect(waitingCount(d, as(s, "hr"))).toBe(4);
    expect(forItCount(d, as(s, "it"))).toBe(2);
    expect(forItCount(d, as(INITIAL, "it"))).toBe(0);
    // The IT manager's To do reads "Fulfil", never a decision.
    const fulfil = inboxTasks(d, as(s, "it")).filter((t) =>
      t.title.startsWith("Fulfil:"));
    expect(fulfil.length).toBe(2);
  });

  it("IT sees no pay: no figure in its notes, rows or PDF", () => {
    let s = send(INITIAL, "it-equipment", MON27);
    s = mark(s, "manager");
    const it = as(s, "it");
    const text = JSON.stringify([itNotes(d, it), itRows(d, it).map(
      (r) => [r.viewText, r.name, r.costClass])]);
    expect(text).not.toMatch(/AED|salary|\d,\d\d\d/);
    const pdf = withViewer(reportPdf(d, as(s, "hr"), true), it);
    expect(pdf.hideAmounts).toBe(true);
    // The report rows carry the cost only for HR and the GM.
    const hr = reportRows(d, as(s, "hr"), true).flat();
    expect(hr.some((c) => typeof c === "object" && c !== null &&
      "fils" in c)).toBe(true);
    const plain = reportRows(d, it, false).flat();
    expect(plain.some((c) => typeof c === "object" && c !== null &&
      "fils" in c)).toBe(false);
  });

  it("the audit trail names the step, never a price", () => {
    const s = send(INITIAL, "it-equipment", MON27);
    const e = auditFor({ type: "it-log", event: { kind: "status",
      status: "ordered", expected: "2026-11-03", reason: null,
      askId: s.catAsks[0]!.id, by: id("it"), on } }, as(s, "it"), d)!;
    expect(e.action).toBe("time.it-status");
    expect(e.summary).not.toMatch(/AED|\d,\d\d\d/);
  });

  it("the report counts requests by type and shows manual steps", () => {
    const s = send(INITIAL, "it-equipment", MON24);
    expect(byType(d, s).find((t) => t.type === "it-equipment")!.total)
      .toBe(1);
    expect(STEPS_BEFORE.length).toBeGreaterThan(STEPS_AFTER.length);
  });
});
