// @vitest-environment node
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { reduce } from "../../src/demo/state";
import { DECLINE_PROBES } from "./decline-probes";

/**
 * The money-out and buying declines (payables, purchase, budgets, sales,
 * CRM quotes, the till, tax, assets, air tickets, temp sheets): each has a
 * reason, stores it trimmed, takes it back on undo where undo exists, and
 * its audit line says a reason was given without the text.
 */

const VALID = "Team cover is needed that week.";
const KEYS = ["pay-acct-decide", "pay-bill-decide", "pay-batch-decide",
  "pur-req-decide", "pur-po-decide", "bud-decide", "bud-reason-decide",
  "sal-quote-decide", "sal-inv-decide", "crm-quote-decide",
  "pos-signoff-decide", "tax-decline", "fa-cat-decide", "fa-run-decide",
  "at-claim-decline", "tmp-sheet-decline"] as const;

const DATA = buildDemoData();

describe("money-out declines: the reason is audited, not copied", () => {
  for (const key of KEYS) {
    it(`${key} says a reason was given and never shows the text`, () => {
      const probe = DECLINE_PROBES[key]!;
      const line = auditFor(probe.decline(VALID), probe.start(), DATA);
      expect(line).not.toBeNull();
      const text = JSON.stringify(line);
      expect(text).toContain("A reason was given");
      expect(text).not.toContain(VALID);
    });
  }
});

describe("payables: the reason is stored trimmed and taken back", () => {
  it("a bank account change keeps its reason until it is undone", () => {
    const probe = DECLINE_PROBES["pay-acct-decide"]!;
    const s = reduce(probe.start(), probe.decline("  Not the right bank  "));
    expect(s.payables.changes[0]).toMatchObject({ state: "declined",
      declineReason: "Not the right bank" });
    const back = reduce(s, { type: "pay-acct-undo", id: "chg-1",
      by: "emp-001" });
    expect(back.payables.changes[0]).toMatchObject({ state: "waiting",
      declineReason: "" });
  });

  it("a bill keeps its reason until it is undone", () => {
    const probe = DECLINE_PROBES["pay-bill-decide"]!;
    const s = reduce(probe.start(), probe.decline("  Wrong customer name  "));
    expect(s.payables.bills[0]).toMatchObject({ state: "declined",
      decideReason: "Wrong customer name" });
    const back = reduce(s, { type: "pay-bill-undo", id: "bill-1",
      by: "emp-001" });
    expect(back.payables.bills[0]).toMatchObject({ state: "waiting",
      decideReason: "" });
  });

  it("a sign-off carries no reason", () => {
    const probe = DECLINE_PROBES["pay-bill-decide"]!;
    const s = reduce(probe.start(), { type: "pay-bill-decide", id: "bill-1",
      verdict: "sign-off", by: "emp-001", on: "2026-10-27" });
    expect(s.payables.bills[0]).toMatchObject({ state: "booked",
      decideReason: "" });
  });
});

describe("budgets and till: the reason is stored trimmed", () => {
  it("a budget decline keeps its reason on the plan", () => {
    const probe = DECLINE_PROBES["bud-decide"]!;
    const s = reduce(probe.start(), probe.decline("  Over the ceiling  "));
    expect(s.budgets.budgets[0]).toMatchObject({ state: "declined",
      decideReason: "Over the ceiling" });
  });

  it("a variance reason that is declined keeps its reason", () => {
    const probe = DECLINE_PROBES["bud-reason-decide"]!;
    const s = reduce(probe.start(), probe.decline("  Not a real cause  "));
    expect(s.budgets.reasons[0]).toMatchObject({ state: "declined",
      declineReason: "Not a real cause" });
  });

  it("a discount decline keeps its reason on the sign-off", () => {
    const probe = DECLINE_PROBES["pos-signoff-decide"]!;
    const s = reduce(probe.start(), probe.decline("  Too deep for this  "));
    expect(s.pos.signoffs[0]).toMatchObject({ status: "declined",
      note: "Too deep for this" });
  });
});

describe("assets and air tickets: the reason is stored trimmed", () => {
  it("a category change keeps its reason", () => {
    const probe = DECLINE_PROBES["fa-cat-decide"]!;
    const s = reduce(probe.start(), probe.decline("  Not for this class  "));
    expect(s.assets.changes[0]).toMatchObject({ state: "declined",
      declineReason: "Not for this class" });
  });

  it("an air ticket claim keeps its reason", () => {
    const probe = DECLINE_PROBES["at-claim-decline"]!;
    const s = reduce(probe.start(), probe.decline("  Not on the plan  "));
    expect(s.atClaims[0]).toMatchObject({ state: "declined",
      declineReason: "Not on the plan" });
  });
});
