// @vitest-environment node
import { describe, expect, it } from "vitest";
import { billReadingFrom } from "@payroll/contract";
import { invoicePdf, SAMPLE_INVOICES } from "@payroll/demo-data";
import { waitingCount } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { sampleIban } from "../../src/demo/data/governance";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { DemoDocumentReader } from "../../src/docread/reader";
import type { Draft, Reading } from "../../src/docread/docread-state";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { ALL_AREAS } from "../../src/nav/areas";
import { fromReading } from "../../src/payables/fromReading";
import { ledgerEvents, linesBalance } from "../../src/payables/events";
import { payablesRecords } from "../../src/payables/records";
import { waitingFor } from "../../src/payables/work";
import { sessionRecords } from "../../src/shell/records";
import { withMe } from "../../src/demo/sign-in";
import { GRANTS, type GrantId } from "../../src/nav/seats";
import { isValidIsoDate } from "@payroll/engine";
import type { PayablesAction } from "../../src/payables/state";
import { world } from "../../src/payables/world";

const d = buildDemoData();
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role });
const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];
const mine = (s: DemoState, role: Role, re: RegExp) => ({
  notes: inboxNotes(d, as(role, s)).filter((n) => re.test(n.id)),
  tasks: inboxTasks(d, as(role, s)).filter((t) => re.test(t.id)),
});
const LEAK = /AED|\d,\d{3}|\bAE\d{2}[\s\d*]*\d{4}\b|\d{15}/;

interface Walk { s: DemoState; trail: string[] }
/** One action as the app does it: the state, then its audit line. */
function go(w: Walk, role: Role, a: PayablesAction): Walk {
  const before = as(role, w.s);
  const next = reduce(before, a as Action);
  const entry = next === before ? null : auditFor(a as Action, before,
    d);
  const s = entry === null ? next : reduce(next, { type: "audit-append",
    entry });
  return { s, trail: entry === null ? w.trail : [...w.trail,
    entry.action] };
}

describe("the untouched story does not move", () => {
  it("keeps the headline figures and HR's waiting count", () => {
    const h = d.headline();
    expect(waitingCount(d, as("hr"))).toBe(4);
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.grossTotalFils)).toBe("93868094");
    expect(String(h.sifTotalFils)).toBe("90843094");
    expect(String(h.heldNetFils)).toBe("2530000");
  });

  it("adds no row, task, count or palette entry before anyone acts", () => {
    for (const role of ROLES) {
      const x = mine(INITIAL, role, /^pay-(bill|acct|batch)-/);
      expect(x.notes).toEqual([]);
      expect(x.tasks).toEqual([]);
      expect(sessionRecords(d, as(role))).toEqual([]);
      for (const a of ALL_AREAS.filter((y) => y.id.startsWith("payables."))) {
        expect(a.count?.({ data: d, state: as(role) }) ?? null).toBeNull();
      }
    }
  });

  it("starts as plain data (it is saved and compared as JSON)", () => {
    expect(() => JSON.stringify(INITIAL.payables)).not.toThrow();
  });
});

describe("a bill travels from entry to the account statement", () => {
  const sup: PayablesAction = { type: "pay-supplier-add", fields: { name:
    "Walk Supplies LLC", nameAr: "", trn: "100999888777666", address: "AD" },
  by: hr, on: d.payCalendar().asOf, acct: { acct: { iban: sampleIban(31),
    bankName: "Sample Commercial A" }, reason: "Account letter" } };
  const on = d.payCalendar().asOf;
  let w: Walk = { s: INITIAL, trail: [] };

  it("a supplier: HR adds it, the GM is asked, then signs off", () => {
    w = go(w, "hr", sup);
    expect(world(w.s.payables).suppliers.at(-1)?.name)
      .toBe("Walk Supplies LLC");
    const ask = mine(w.s, "gm", /^pay-acct-/);
    expect(ask.tasks).toHaveLength(1);
    expect(ask.notes).toHaveLength(1);
    expect(mine(w.s, "hr", /^pay-acct-/).tasks).toEqual([]);
    expect(mine(w.s, "it", /^pay-/)).toEqual({ notes: [], tasks: [] });
    expect(sessionRecords(d, as("hr", w.s)).map((r) => r.label))
      .toContain("Supplier, Walk Supplies LLC");
    expect(sessionRecords(d, as("it", w.s))).toEqual([]);
    w = go(w, "gm", { type: "pay-acct-decide", id: "chg-1",
      verdict: "sign-off", by: gm, on });
    expect(mine(w.s, "gm", /^pay-acct-ask/).tasks).toEqual([]);
    expect(mine(w.s, "hr", /^pay-acct-done/).notes).toHaveLength(1);
  });

  it("a bill: draft, sent, signed off by the other person, booked", () => {
    w = go(w, "hr", { type: "pay-bill-save", by: hr, on, bill: { id: "",
      supplierId: "sup-1", number: "WS-100", issueDate: on, dueDate: "",
      lines: [{ description: "Licences", net: 200_000, vat: 10_000,
        account: "6120", taxCode: "SR" }], printedTotal: 210_000,
      source: "hand", fromDraft: null, fileHash: null } });
    expect(world(w.s.payables).bills.at(-1)?.state).toBe("draft");
    expect(waitingFor(as("gm", w.s), gm).bills).toEqual([]);
    w = go(w, "hr", { type: "pay-bill-submit", id: "bill-1", by: hr,
      dupReason: "" });
    expect(waitingFor(as("gm", w.s), gm).bills.map((b) => b.id))
      .toEqual(["bill-1"]);
    expect(waitingFor(as("hr", w.s), hr).bills).toEqual([]);
    expect(mine(w.s, "gm", /^pay-bill-/).tasks).toHaveLength(1);
    expect(mine(w.s, "it", /^pay-/)).toEqual({ notes: [], tasks: [] });
    expect(waitingCount(d, as("hr", w.s))).toBe(4);
    w = go(w, "gm", { type: "pay-bill-decide", id: "bill-1", verdict:
      "sign-off", by: gm, on, reason: "" });
    expect(world(w.s.payables).bills.at(-1)?.state).toBe("booked");
    expect(mine(w.s, "hr", /^pay-bill-done/).notes).toHaveLength(1);
    const ev = ledgerEvents(w.s.payables).find((e) =>
      e.kind === "bill-booked" && e.billId === "bill-1");
    expect(ev).toMatchObject({ kind: "bill-booked", net: 200_000n,
      vat: 10_000n, gross: 210_000n });
    expect(ev !== undefined && linesBalance(ev.lines)).toBe(true);
  });

  it("a batch: proposed, signed off, marked as paid", () => {
    w = go(w, "hr", { type: "pay-batch-create", billIds: ["bill-1"],
      by: hr, on });
    expect(mine(w.s, "gm", /^pay-batch-/).tasks).toHaveLength(1);
    w = go(w, "gm", { type: "pay-batch-decide", id: "batch-1", verdict:
      "sign-off", by: gm, on, reason: "" });
    w = go(w, "hr", { type: "pay-batch-paid", id: "batch-1", by: hr, on });
    expect(world(w.s.payables).bills.at(-1)?.state).toBe("paid");
    expect(ledgerEvents(w.s.payables).filter((e) =>
      e.kind === "batch-paid" && e.batchId === "batch-1")).toHaveLength(1);
    expect(ledgerEvents(w.s.payables).some((e) =>
      e.kind === "payment-cleared" && e.batchId === "batch-1")).toBe(false);
  });

  it("the account statement then confirms it", () => {
    w = go(w, "hr", { type: "pay-stmt-add", date: on,
      text: "Transfer PB-0003", amount: 210_000, by: hr });
    expect(ledgerEvents(w.s.payables).filter((e) =>
      e.kind === "payment-cleared" && e.batchId === "batch-1"))
      .toHaveLength(1);
    expect(ledgerEvents(w.s.payables).every((e) =>
      linesBalance(e.lines))).toBe(true);
  });

  it("every step wrote one audit line, with no amount, IBAN or TRN", () => {
    expect(w.trail).toEqual(["pay.supplier-added",
      "pay.acct-change-signed-off", "pay.bill-drafted", "pay.bill-sent",
      "pay.bill-signed-off", "pay.batch-proposed", "pay.batch-signed-off",
      "pay.batch-paid", "pay.statement-line-added"]);
    expect(w.s.auditAdded.filter((a) => a.action.startsWith("pay.")))
      .toHaveLength(9);
    for (const a of w.s.auditAdded) expect(a.summary).not.toMatch(LEAK);
  });

  it("a refused step writes no audit line", () => {
    const before = w.s;
    const again = go(w, "hr", { type: "pay-batch-paid", id: "batch-1",
      by: hr, on });
    expect(again.s.payables).toBe(before.payables);
    expect(again.trail).toEqual(w.trail);
  });

  it("no row, task or note holds an amount, IBAN or TRN", () => {
    for (const role of ROLES) {
      const x = mine(w.s, role, /^pay-/);
      for (const n of x.notes) {
        expect(`${n.title} ${n.body}`).not.toMatch(LEAK);
      }
      for (const t of x.tasks) {
        expect(`${t.title} ${t.detail}`).not.toMatch(LEAK);
      }
    }
    for (const r of payablesRecords(d, as("hr", w.s))) {
      expect(`${r.label} ${r.hint}`).not.toMatch(LEAK);
    }
  });

  it("taking a decision back takes its event back", () => {
    let u: Walk = { s: INITIAL, trail: [] };
    const bill: PayablesAction = { type: "pay-bill-save", by: hr, on,
      bill: { id: "", supplierId: "sup-s1", number: "UN-1", issueDate: on,
        dueDate: "", lines: [{ description: "Cables", net: 10_000,
          vat: 500, account: "6110", taxCode: "SR" }], printedTotal: null,
        source: "hand", fromDraft: null, fileHash: null } };
    u = go(u, "hr", bill);
    u = go(u, "hr", { type: "pay-bill-submit", id: "bill-1", by: hr,
      dupReason: "" });
    u = go(u, "gm", { type: "pay-bill-decide", id: "bill-1", verdict:
      "sign-off", by: gm, on, reason: "" });
    const n = (x: Walk): number => ledgerEvents(x.s.payables)
      .filter((e) => e.kind === "bill-booked").length;
    expect(n(u)).toBe(5);
    u = go(u, "gm", { type: "pay-bill-undo", id: "bill-1", by: gm });
    expect(n(u)).toBe(4);
    expect(u.trail.at(-1)).toBe("pay.bill-decision-undone");
  });
});

describe("a bill from the document reader", () => {
  it("is a draft with no account, no tax code and no VAT of its own",
    async () => {
      const sample = SAMPLE_INVOICES.find((x) => x.id === "garage")!;
      const read = await new DemoDocumentReader().read({
        bytes: invoicePdf(sample), mime: "application/pdf", name: "g.pdf" });
      expect(read.ok).toBe(true);
      if (!read.ok) return;
      const values = Object.fromEntries(read.fields.map((f) =>
        [f.key, f.value]));
      const draft: Draft = { id: "dd-1", readingId: "dr-1", target: "payable",
        subject: null, values, lines: read.lines, state: "signed-off",
        by: hr, role: "hr", on: "2026-10-27", decidedBy: gm,
        decidedOn: "2026-10-27", reason: "", ref: null };
      const reading = { id: "dr-1", hash: "a".repeat(64), result: read } as
        unknown as Reading;
      const s = world(INITIAL.payables).suppliers;
      const r = fromReading(draft, reading, s);
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      // The garage is a seeded supplier: found by its TRN.
      expect(r.value.supplierId).toBe("sup-s2");
      const i = r.value.input;
      expect(i.number).toBe(sample.number);
      expect(isValidIsoDate(i.issueDate)).toBe(true);
      expect(i.source).toBe("reading");
      expect(i.fromDraft).toBe("dd-1");
      expect(i.lines).toHaveLength(sample.lines.length);
      expect(i.lines.every((l) => l.vat === null && l.account === "" &&
        l.taxCode === "UND")).toBe(true);
      // The same mapper the API uses, run on the same reading.
      const m = billReadingFrom({ ok: true, docClass: "invoice",
        fields: read.fields.map((f) => ({ key: f.key, value: f.value,
          confidence: f.confidence, source: f.source,
          region: f.region === null ? null : { page: f.region.page } })),
        lines: read.lines.map((l) => ({ description: l.description,
          qty: l.qty, unit: l.unit, amount: l.amount })) }, {
        entityId: "00000000-0000-4000-8000-000000000001", readerId: "demo",
        readerKind: "demo", fileId: null, sha256: "a".repeat(64) });
      expect(m.ok && m.body.reading.lines.map((l) => l.net)).toEqual(
        i.lines.map((l) => `${Math.trunc(l.net / 100)}.${String(l.net % 100)
          .padStart(2, "0")}`));
    });
});

describe("the finance seats", () => {
  const acct = "emp-027";
  const officer = "emp-026";
  const seatState = (who: string, g: GrantId, s: DemoState): DemoState =>
    ({ ...s, role: "employee", seatGrants: [g], meId: who });
  const dd = (who: string) => withMe(d, who, false);
  const on = d.payCalendar().asOf;
  // HR sends a bill for a second person to sign off.
  const sent = (): DemoState => {
    let w: Walk = { s: INITIAL, trail: [] };
    w = go(w, "hr", { type: "pay-bill-save", by: hr, on, bill: { id: "",
      supplierId: "sup-s1", number: "FS-1", issueDate: on, dueDate: "",
      lines: [{ description: "Cables", net: 10_000, vat: 500,
        account: "6110", taxCode: "SR" }], printedTotal: null,
      source: "hand", fromDraft: null, fileHash: null } });
    return go(w, "hr", { type: "pay-bill-submit", id: "bill-1", by: hr,
      dupReason: "" }).s;
  };
  const rows = (who: string, g: GrantId, s: DemoState) => {
    const st = seatState(who, g, s);
    const dm = dd(who);
    return [...inboxNotes(dm, st), ...inboxTasks(dm, st)]
      .filter((x) => /^pay-(bill|acct|batch)-/.test(x.id)).length +
      sessionRecords(dm, st).length;
  };

  it("are told only of what waits for them, now their grants list " +
    "Payables (24bf), and of nothing before anyone acts", () => {
    for (const [who, g] of [[acct, "accountant"], [officer,
      "finance_officer"]] as const) {
      expect(rows(who, g, INITIAL)).toBe(0);
      expect(rows(who, g, sent())).toBe(3);
    }
  });

  it("are told, and only of what waits for them, once a grant lists " +
    "Payables", () => {
    const g = GRANTS.find((x) => x.id === "finance_officer")!;
    const areas = g.areas as string[];
    areas.push("payables.bills");
    try {
      // No outcome note from the seeds this seat's staff made.
      expect(rows(officer, "finance_officer", INITIAL)).toBe(0);
      // The sent bill waits for the officer: a task, a bell note and
      // the palette's entry for the bill.
      expect(rows(officer, "finance_officer", sent())).toBe(3);
    } finally {
      areas.pop();
    }
  });
});
