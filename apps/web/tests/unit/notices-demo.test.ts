import { afterEach, describe, expect, it, vi } from "vitest";
import { ALL_AREAS } from "../../src/nav/areas";
import { mayOpen, roleAllows } from "../../src/nav/registry";
import { amountsHidden } from "../../src/ui/mask";
import { maskMoney, MONEY_MASK } from "../../src/ui/maskText";
import { notifyEmailAudit } from "../../src/notify/email/audit";
import { demoMailbox, linkOf } from "../../src/notify/email/channel";
import { digestRelease, DIGEST_AT } from "../../src/notify/email/quiet";
import {
  inAppOn,
  NOTIFY_EMAIL_INITIAL,
  prefOf,
  reduceNotifyEmail,
  type NotifyEmailAction,
  type NotifyEmailSlice,
  type SendItem,
  type Stamp,
} from "../../src/notify/email/state";
import {
  DEFAULT_LINK,
  DIGEST_KIND,
  EMAIL_KINDS,
  ESSENTIAL_KINDS,
  isEssential,
  looksLikeMoney,
  TEMPLATES,
  unsubscribeOffered,
} from "../../src/notify/email/templates";
import {
  CHAT_CONNECTORS,
  chatStatus,
  demoChatTraffic,
  demoConnector,
} from "../../src/notify/chat-hook";

const by: Stamp = { who: "Hana", role: "HR", on: "2026-11-30" };
const run = (s: NotifyEmailSlice, ...a: NotifyEmailAction[]) =>
  a.reduce((x, y) => reduceNotifyEmail(x, y), s);
const item = (over: Partial<SendItem> = {}): SendItem => ({
  kind: "leave-booked", employeeId: "e1", to: "e1@zarqan.example",
  params: { name: "E", from: "2026-12-01", to: "2026-12-02" },
  day: "2026-11-30", at: "10:00", ...over });
const on = (s: NotifyEmailSlice) => run(s, { type: "notify-email-setting",
  by, change: { t: "enabled", on: true } });
type PrefChange = Extract<NotifyEmailAction,
  { type: "notify-email-pref" }>["change"];
const pref = (s: NotifyEmailSlice, change: PrefChange) =>
  run(s, { type: "notify-email-pref", by, employeeId: "e1", change });
const optIn = (s: NotifyEmailSlice) => pref(s, { t: "opt",
  kind: "leave-booked", on: true });
const last = (s: NotifyEmailSlice) => s.notifyEmail.log[0]!;
const settleAt = (s: NotifyEmailSlice, day: string, at: string) =>
  run(s, { type: "notify-email-settle", by, day, at });

describe("required notices", () => {
  const req = (over: Partial<SendItem> = {}) => item({
    kind: "decision-request", params: { name: "E",
      what: "A leave request", link: "#/time-off" }, ...over });

  it("go out without an opt-in and are never held", () => {
    let s = on(NOTIFY_EMAIL_INITIAL);
    s = run(s, { type: "notify-email-pref", by, employeeId: "e1",
      change: { t: "digest", digest: "daily" } },
    { type: "notify-email-batch", by, items: [req({ at: "23:30" })] });
    expect(last(s)).toMatchObject({ state: "delivered", reason: "" });
  });

  it("cannot be switched off or unsubscribed", () => {
    let s = on(NOTIFY_EMAIL_INITIAL);
    s = pref(s, { t: "unsubscribe", kind: "decision-request" });
    s = pref(s, { t: "opt", kind: "decision-request", on: false });
    s = pref(s, { t: "inApp", kind: "decision-request", on: false });
    const p = prefOf(s.notifyEmail, "e1");
    expect(p.optIn["decision-request"]).toBeUndefined();
    expect(p.inApp["decision-request"]).toBeUndefined();
    expect(inAppOn(p, "decision-request")).toBe(true);
  });

  it("is the decision and expiring-paper kinds only", () => {
    expect(ESSENTIAL_KINDS).toEqual(["decision-request",
      "expiring-papers"]);
    expect(EMAIL_KINDS.filter(isEssential)).toEqual(ESSENTIAL_KINDS);
  });
});

describe("unsubscribe and channels", () => {
  it("unsubscribes one non-required kind and keeps the rest", () => {
    let s = optIn(on(NOTIFY_EMAIL_INITIAL));
    s = pref(s, { t: "unsubscribe", kind: "leave-booked" });
    s = run(s, { type: "notify-email-batch", by, items: [item()] });
    expect(last(s).reason).toBe("no-opt-in");
    expect(prefOf(s.notifyEmail, "e1").optIn["leave-booked"]).toBe(false);
  });

  it("keeps in-app on until a non-required kind is turned off", () => {
    let s = NOTIFY_EMAIL_INITIAL;
    expect(inAppOn(prefOf(s.notifyEmail, "e1"), "leave-booked")).toBe(true);
    s = pref(s, { t: "inApp", kind: "leave-booked", on: false });
    expect(inAppOn(prefOf(s.notifyEmail, "e1"), "leave-booked")).toBe(false);
  });
});

describe("daily digest", () => {
  it("holds notices to the digest time and sends one mail", () => {
    let s = pref(optIn(on(NOTIFY_EMAIL_INITIAL)), { t: "digest",
      digest: "daily" });
    s = run(s, { type: "notify-email-batch", by, items: [item(),
      item({ at: "11:00", params: { name: "E", from: "2026-12-03",
        to: "2026-12-04" } })] });
    expect(s.notifyEmail.log.map((e) => e.reason)).toEqual(["digest",
      "digest"]);
    expect(last(s).holdUntil).toBe("2026-11-30T17:00");
    s = settleAt(s, "2026-11-30", "16:59");
    expect(s.notifyEmail.log.every((e) => e.state === "queued")).toBe(true);
    s = settleAt(s, "2026-11-30", "17:00");
    expect(last(s)).toMatchObject({ kind: DIGEST_KIND,
      state: "delivered", params: { name: "E", count: "2" } });
    expect(s.notifyEmail.log.slice(1).map((e) => e.reason)).toEqual([
      "in-digest", "in-digest"]);
    const n = s.notifyEmail.log.length;
    s = settleAt(s, "2026-11-30", "18:00");
    expect(s.notifyEmail.log.length).toBe(n);
  });

  it("moves a notice made after the digest time to tomorrow", () => {
    expect(DIGEST_AT).toBe("17:00");
    expect(digestRelease("2026-11-30", "09:00"))
      .toBe("2026-11-30T17:00");
    expect(digestRelease("2026-11-30", "17:30"))
      .toBe("2026-12-01T17:00");
  });

  it("keeps the immediate default and quiet-hour holds", () => {
    let s = optIn(on(NOTIFY_EMAIL_INITIAL));
    s = run(s, { type: "notify-email-batch", by,
      items: [item({ at: "23:30" })] });
    expect(last(s)).toMatchObject({ state: "queued",
      reason: "quiet-hours" });
  });
});

describe("templates and mailbox", () => {
  const box = demoMailbox();
  const digest = { name: "E", count: "3", link: "#/notify-email/mailbox" };

  it("the digest is money-free and takes its declared parameters", () => {
    const r = box.prepare({ kind: DIGEST_KIND, to: "a@b.example",
      params: digest, language: "ar", seq: 1 });
    expect(r.ok).toBe(true);
    if (r.ok) {
      const text = JSON.stringify(r.prepared);
      expect(text).not.toMatch(/\d\.\d{2}|AED|درهم/);
    }
    expect(box.prepare({ kind: DIGEST_KIND, to: "a@b.example",
      params: { ...digest, count: "AED 3" }, language: "en", seq: 2 }))
      .toEqual({ ok: false, code: "money-value" });
  });

  it("refuses a money value in any body", () => {
    expect(box.prepare({ kind: "leave-booked", to: "a@b.example",
      params: { name: "AED 5,000.00", from: "a", to: "b" }, language: "en",
      seq: 3 })).toEqual({ ok: false, code: "money-value" });
  });

  it("gives every kind a hash link back into the app", () => {
    for (const k of [...EMAIL_KINDS, DIGEST_KIND]) {
      expect(DEFAULT_LINK[k]).toMatch(/^#\//);
    }
    expect(linkOf("payslip-ready", { link: "#/me/payslips" }))
      .toBe("#/me/payslips");
    expect(linkOf("leave-booked", {})).toBe("#/time-off");
  });
});

describe("chat hook", () => {
  it("has no connector and reports not connected", () => {
    expect(CHAT_CONNECTORS).toHaveLength(0);
    expect(chatStatus()).toEqual({ state: "not-connected", count: 0 });
  });
});

describe("audit lines for the new changes", () => {
  const make = (action: string, _area: unknown, _subject: unknown,
    summary: string) => ({ action, summary }) as never;
  const change = (c: PrefChange) =>
    notifyEmailAudit({ type: "notify-email-pref", by, employeeId: "e1",
      change: c }, make, "Hana") as unknown as { action: string };
  it("names digest, unsubscribe and channel changes", () => {
    expect(change({ t: "digest", digest: "daily" }).action)
      .toBe("setup.notify-email-digest");
    expect(change({ t: "unsubscribe", kind: "leave-booked" }).action)
      .toBe("setup.notify-email-unsubscribe");
    expect(change({ t: "inApp", kind: "leave-booked", on: false }).action)
      .toBe("setup.notify-email-channel");
  });
});

describe("required notices stay on at company level", () => {
  const req = (over: Partial<SendItem> = {}) => item({
    kind: "decision-request", params: { name: "E",
      what: "A leave request", link: "#/time-off" }, ...over });

  it("the company kind switch cannot turn a required kind off", () => {
    let s = on(NOTIFY_EMAIL_INITIAL);
    s = run(s, { type: "notify-email-setting", by,
      change: { t: "kind", kind: "decision-request", on: false } });
    expect(s.notifyEmail.kinds["decision-request"]).toBe(true);
    s = run(s, { type: "notify-email-batch", by, items: [req()] });
    expect(last(s)).toMatchObject({ state: "delivered", reason: "" });
  });

  it("a non-required kind still switches off company-wide", () => {
    let s = optIn(on(NOTIFY_EMAIL_INITIAL));
    s = run(s, { type: "notify-email-setting", by,
      change: { t: "kind", kind: "leave-booked", on: false } });
    expect(s.notifyEmail.kinds["leave-booked"]).toBe(false);
  });
});

describe("unsubscribe button by kind", () => {
  it("is offered for non-required kinds only", () => {
    expect(unsubscribeOffered("leave-booked")).toBe(true);
    expect(unsubscribeOffered("payslip-ready")).toBe(true);
    expect(unsubscribeOffered("leave-declined")).toBe(true);
    expect(unsubscribeOffered("decision-request")).toBe(false);
    expect(unsubscribeOffered("expiring-papers")).toBe(false);
    expect(unsubscribeOffered(DIGEST_KIND)).toBe(false);
  });

  it("is refused for every required kind even when asked", () => {
    let s = on(NOTIFY_EMAIL_INITIAL);
    for (const k of ESSENTIAL_KINDS) {
      s = pref(s, { t: "unsubscribe", kind: k });
    }
    expect(prefOf(s.notifyEmail, "e1").optIn).toEqual({});
  });
});

describe("chat Demo connector", () => {
  afterEach(() => vi.restoreAllMocks());

  it("is labelled, simulated and never reaches a service", () => {
    const spy = vi.spyOn(globalThis, "fetch");
    const d = demoConnector.describe();
    expect(demoConnector.label).toBe("Demo connector");
    expect(d.simulated).toBe(true);
    const p = demoConnector.prepare({ kind: "decision-request",
      to: "finance-team", params: { text: "x" }, language: "en", seq: 1 });
    expect(p.ok).toBe(true);
    if (p.ok) {
      const r = demoConnector.send(p.prepared);
      expect(r).toMatchObject({ state: "queued", simulated: true });
      expect(demoConnector.status(r, p.prepared)).toMatchObject({
        state: "failed", reason: "not-connected" });
    }
    expect(spy).not.toHaveBeenCalled();
  });

  it("refuses a prepare with no target", () => {
    expect(demoConnector.prepare({ kind: "decision-request", to: " ",
      params: {}, language: "en", seq: 1 })).toEqual({ ok: false,
      code: "no-target" });
  });

  it("is not in the registry, so chat stays not connected", () => {
    expect(CHAT_CONNECTORS).not.toContain(demoConnector);
    expect(chatStatus()).toEqual({ state: "not-connected", count: 0 });
  });

  it("makes fictional traffic in both languages, with no braces", () => {
    const lines = demoChatTraffic(1);
    expect(lines.map((l) => l.reference)).toEqual(["CHT-0001",
      "CHT-0002"]);
    for (const l of lines) {
      for (const text of [l.en, l.ar]) {
        expect(text.length).toBeGreaterThan(0);
        expect(text).not.toMatch(/[{}]/);
        expect(text).not.toMatch(/approv/i);
        expect(looksLikeMoney(text)).toBe(false);
      }
    }
  });
});

describe("money on the notice pages", () => {
  it("no template, sample or traffic line carries a money value", () => {
    for (const t of Object.values(TEMPLATES)) {
      for (const v of Object.values(t.sample)) {
        expect(looksLikeMoney(v)).toBe(false);
      }
    }
    for (const l of demoChatTraffic(1)) {
      expect(looksLikeMoney(l.en)).toBe(false);
      expect(looksLikeMoney(l.ar)).toBe(false);
    }
  });

  it("a money value in a notice text is masked while amounts are hidden",
    () => {
      const hidden = { hideAmounts: true, role: "hr" };
      expect(amountsHidden(hidden)).toBe(true);
      const line = "Net pay AED 5,000.00 is in the notice";
      expect(maskMoney(line)).not.toMatch(/5,000\.00/);
      expect(maskMoney(line)).toContain(MONEY_MASK);
    });
});

describe("seat refusal by URL on the notice pages", () => {
  const route = (rest: string[]) => ({ section: "notify-email" as const,
    rest });
  const chairman = { role: "gm" as const, grants: ["chairman_readonly" as
    const], readOnly: true };
  const SETTINGS = route(["settings"]);
  const MINE = route(["mine"]);
  const MAILBOX = route(["mailbox"]);

  it("the company settings page is HR, General manager and IT only", () => {
    expect(mayOpen("hr", SETTINGS)).toBe(true);
    expect(mayOpen("gm", SETTINGS)).toBe(true);
    expect(mayOpen("it", SETTINGS)).toBe(true);
    expect(mayOpen("manager", SETTINGS)).toBe(false);
    expect(mayOpen("employee", SETTINGS)).toBe(false);
    expect(mayOpen(chairman, SETTINGS)).toBe(false);
  });

  it("My notifications is open to every working seat", () => {
    for (const r of ["hr", "gm", "it", "manager", "employee"] as const) {
      expect(mayOpen(r, MINE)).toBe(true);
    }
    expect(mayOpen(chairman, MINE)).toBe(false);
  });

  it("the Demo mailbox is open to every working seat", () => {
    for (const r of ["hr", "gm", "it", "manager", "employee"] as const) {
      expect(mayOpen(r, MAILBOX)).toBe(true);
    }
    expect(mayOpen(chairman, MAILBOX)).toBe(false);
  });

  it("the settings area itself refuses the employee and manager seats", () => {
    const a = ALL_AREAS.find((x) => x.id === "setup.notify-email")!;
    expect(roleAllows(a, { role: "employee", grants: [] })).toBe(false);
    expect(roleAllows(a, { role: "manager", grants: [] })).toBe(false);
    expect(roleAllows(a, { role: "it", grants: [] })).toBe(true);
  });
});
