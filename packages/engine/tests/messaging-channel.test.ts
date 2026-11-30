import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_MESSAGING,
  MESSAGE_BODY,
  MESSAGE_KINDS,
  MESSAGE_PARAMS,
  PASSWORD_RULE_WORDS,
  channelOf,
  checkDemoPhone,
  phoneLast4,
  type MessageIntent,
  type MessageKind,
} from "../src/index";

/**
 * The messaging channel port (LEDGER 24cw): table tests for the demo
 * channel, and properties that hold for every message it prepares.
 */
const demo = channelOf(DEFAULT_MESSAGING);
const PARAMS_OK: Record<string, string> = { name: "Aisha Demo",
  month: "October 2026", from: "3 Nov", to: "7 Nov" };
const intent = (kind: MessageKind, to = "+971 50 000 0042", seq = 1)
  : MessageIntent => ({ kind, to, seq, params: Object.fromEntries(
    MESSAGE_PARAMS[kind].map((k) => [k, PARAMS_OK[k] ?? ""])) });

describe("the demo channel", () => {
  it("is labelled simulated and has no credential in its shape", () => {
    expect(demo.describe().simulated).toBe(true);
    expect(Object.keys(DEFAULT_MESSAGING).sort())
      .toEqual(["id", "notices", "unreachable"]);
  });

  it("prepares a locked payslip link with a rule, never a value", () => {
    const r = demo.prepare(intent("payslip-ready"));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.prepared.link).toBe(
      "demo-file:payslip-October-2026-MSG-0001.pdf");
    expect(r.prepared.link).not.toMatch(/https?:/);
    expect(r.prepared.passwordRule).toBe("birth-day-month-last4");
    expect(r.prepared.body.en).toContain(
      PASSWORD_RULE_WORDS["birth-day-month-last4"].en);
    expect(r.prepared.body.ar).toContain(
      PASSWORD_RULE_WORDS["birth-day-month-last4"].ar);
  });

  it("keeps the decision request's words as they were", () => {
    const r = demo.prepare({ ...intent("decision-request"),
      params: { name: "Omar Demo", from: "3 Nov", to: "7 Nov" } });
    expect(r.ok && r.prepared.body.en).toBe("Leave: Omar Demo asks for " +
      "leave from 3 Nov to 7 Nov. Reply YES to book or NO to decline.");
  });

  it("refuses a real number, a bad number and an amount", () => {
    expect(checkDemoPhone("+971 50 000 0042")).toBeNull();
    expect(checkDemoPhone("+971 50 123 4567")).toBe("MSG_PHONE_NOT_DEMO");
    expect(checkDemoPhone("0500000042")).toBe("MSG_PHONE_FORMAT");
    const bad = demo.prepare({ ...intent("pay-paid"),
      params: { name: "A", month: "93,373.09" } });
    expect(bad).toEqual({ ok: false, code: "MSG_PARAM_AMOUNT" });
    const extra = demo.prepare({ ...intent("pay-paid"),
      params: { name: "A", month: "Oct", net: "x" } });
    expect(extra).toEqual({ ok: false, code: "MSG_PARAM_UNKNOWN" });
    expect(demo.prepare({ ...intent("pay-paid"), params: { name: "A" } }))
      .toEqual({ ok: false, code: "MSG_PARAM_MISSING" });
    expect(demo.prepare(intent("pay-paid", "+971 50 000 0042", 0)))
      .toEqual({ ok: false, code: "MSG_SEQ_INVALID" });
  });

  it("delivers, except the listed last four, with a reason code", () => {
    const ok = demo.prepare(intent("test-notice"));
    const gone = demo.prepare(intent("test-notice", "+971 50 000 0000"));
    if (!ok.ok || !gone.ok) throw new Error("prepare");
    expect(demo.status(demo.send(ok.prepared), ok.prepared))
      .toEqual({ reference: "MSG-0001", state: "delivered", reason: "" });
    expect(demo.status(demo.send(gone.prepared), gone.prepared))
      .toMatchObject({ state: "failed", reason: "demo-unreachable" });
    expect(demo.send(ok.prepared).state).toBe("queued");
  });

  it("a real messaging app is not connected and refuses", () => {
    const app = channelOf({ ...DEFAULT_MESSAGING, id: "messaging-app" });
    expect(app.describe().simulated).toBe(false);
    expect(app.prepare(intent("test-notice")))
      .toEqual({ ok: false, code: "MSG_NOT_CONNECTED" });
  });

  it("has both languages and the same holes for every kind", () => {
    const holes = (t: string) => [...t.matchAll(/\{(\w+)\}/g)]
      .map((m) => m[1]).sort();
    for (const k of MESSAGE_KINDS) {
      expect(holes(MESSAGE_BODY[k].ar)).toEqual(holes(MESSAGE_BODY[k].en));
      expect(MESSAGE_BODY[k].ar).toMatch(/[؀-ۿ]/);
    }
  });
});

const digits = fc.integer({ min: 0, max: 9999 })
  .map((n) => `+97150000${String(n).padStart(4, "0")}`);
const kind = fc.constantFrom(...MESSAGE_KINDS);
const word = fc.stringMatching(/^[A-Za-z ]{1,12}$/)
  .filter((s) => s.trim() !== "");

describe("properties of every prepared message", () => {
  it("is deterministic, and never carries an amount or a number run", () => {
    fc.assert(fc.property(kind, digits, word, fc.integer({ min: 1,
      max: 9999 }), (k, to, w, seq) => {
      const i: MessageIntent = { kind: k, to, seq, params:
        Object.fromEntries(MESSAGE_PARAMS[k].map((p) => [p, w])) };
      const a = demo.prepare(i);
      expect(demo.prepare(i)).toEqual(a);
      expect(a.ok).toBe(true);
      if (!a.ok) return;
      for (const t of [a.prepared.body.en, a.prepared.body.ar]) {
        expect(t).not.toMatch(/\d[\d,]*\.\d{2}/);
        expect(t).not.toMatch(/\{\w+\}/);
      }
    }));
  });

  it("refuses any parameter outside the kind's list", () => {
    fc.assert(fc.property(kind, digits, fc.stringMatching(/^[a-z]{3,8}$/)
      .filter((s) => !["name", "month", "from", "to"].includes(s)),
    (k, to, extra) => {
      const params = { ...Object.fromEntries(MESSAGE_PARAMS[k]
        .map((p) => [p, "x"])), [extra]: "x" };
      expect(demo.prepare({ kind: k, to, seq: 1, params }))
        .toEqual({ ok: false, code: "MSG_PARAM_UNKNOWN" });
    }));
  });

  it("refuses an amount in any parameter", () => {
    fc.assert(fc.property(kind, digits, fc.integer({ min: 0,
      max: 99999999 }), (k, to, n) => {
      const amount = `${(n / 100).toFixed(2)}`;
      const params = Object.fromEntries(MESSAGE_PARAMS[k]
        .map((p) => [p, amount]));
      expect(demo.prepare({ kind: k, to, seq: 1, params }))
        .toEqual({ ok: false, code: "MSG_PARAM_AMOUNT" });
    }));
  });

  it("accepts exactly the demo range for a phone", () => {
    fc.assert(fc.property(digits, (p) => {
      expect(checkDemoPhone(p)).toBeNull();
      expect(phoneLast4(p)).toBe(p.slice(-4));
    }));
    fc.assert(fc.property(fc.stringMatching(/^\+9715[1-9]\d{7}$/),
      (p) => {
        expect(checkDemoPhone(p)).toBe("MSG_PHONE_NOT_DEMO");
      }));
  });
});
