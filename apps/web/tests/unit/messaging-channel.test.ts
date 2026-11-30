import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { mayOptIn, mayWork } from "../../src/messaging-channel/access";
import { AREAS } from "../../src/messaging-channel/areas";
import {
  CONSENT_VERSION,
  consentOf,
  consents,
  deliveries,
  optedIn,
  type MsgDraftEvent,
} from "../../src/messaging-channel/model";
import { lastFourMatches, whyNot } from "../../src/messaging-channel/rules";
import { WORDS, say, type WordKey } from "../../src/messaging-channel/words";

const src = buildDemoSource();
const d = src.at({});
const hr = d.people.personas().hrId;
const gm = d.people.personas().gmId;
const e1 = d.people.personas().managerId;
const e2 = d.people.personas().employeeId;
const on = "2026-10-27T09:30";
const PHONE = "+971 50 000 0042";
const NO_REACH = "+971 50 000 0000";

const optin = (by: string, employee: string, phone = PHONE)
  : MsgDraftEvent => ({ kind: "optin", by, on, employee, phone });
const confirm = (by: string, employee: string): MsgDraftEvent =>
  ({ kind: "confirm", by, on, employee, version: CONSENT_VERSION });
const optout = (by: string, employee: string): MsgDraftEvent =>
  ({ kind: "optout", by, on, employee });
const send = (employee: string, to = PHONE, mkind: "payslip-ready" |
  "test-notice" = "test-notice"): MsgDraftEvent => ({ kind: "send", by: hr,
  on, employee, mkind, ref: "", to, asked: false,
  params: mkind === "test-notice" ? { name: "A" }
    : { name: "A", month: "2026-10" } });

const act = (s: DemoState, e: MsgDraftEvent) => {
  const a = { type: "msg-log" as const, event: e };
  const next = reduce(s, a);
  return { next, line: next === s ? null : auditFor(a, s, src.at({})) };
};
const run = (...es: MsgDraftEvent[]): DemoState =>
  es.reduce((s, e) => act(s, e).next, { ...INITIAL } as DemoState);

describe("opting in: only the person, with a confirmation", () => {
  it("HR cannot turn a phone on for anyone", () => {
    expect(whyNot([], optin(hr, "emp-001"), 1)).toBe("MSG_ONLY_SELF");
    expect(act({ ...INITIAL }, optin(hr, "emp-001")).line).toBeNull();
  });

  it("takes a demo number, then a confirmation, then it is on", () => {
    expect(whyNot([], optin(e1, e1, "+971 50 123 4567"), 1))
      .toBe("MSG_PHONE_NOT_DEMO");
    expect(whyNot([], optin(e1, e1, "050"), 1))
      .toBe("MSG_PHONE_FORMAT");
    const s = run(optin(e1, e1));
    expect(consentOf(s.msgLog, e1).state).toBe("pending");
    expect(optedIn(s.msgLog)).toEqual([]);
    expect(whyNot(s.msgLog, confirm(hr, e1), 2)).toBe("MSG_ONLY_SELF");
    const t = run(optin(e1, e1), confirm(e1, e1));
    expect(consentOf(t.msgLog, e1)).toMatchObject({ state: "on",
      version: CONSENT_VERSION });
    expect(whyNot(t.msgLog, optin(e1, e1), 3)).toBe("MSG_ALREADY_ON");
  });

  it("checks the last four digits typed back", () => {
    expect(lastFourMatches(PHONE, "0042")).toBe(true);
    expect(lastFourMatches(PHONE, " 0042 ")).toBe(true);
    expect(lastFourMatches(PHONE, "0043")).toBe(false);
  });

  it("opts out at any time, only by the person, and records it", () => {
    const s = run(optin(e1, e1), confirm(e1, e1));
    expect(whyNot(s.msgLog, optout(hr, e1), 3)).toBe("MSG_ONLY_SELF");
    const t = run(optin(e1, e1), confirm(e1, e1), optout(e1, e1));
    expect(consentOf(t.msgLog, e1).state).toBe("off");
    expect(whyNot(t.msgLog, optout(e1, e1), 4))
      .toBe("MSG_NOT_OPTED_IN");
    expect(consents(t.msgLog)).toHaveLength(1);
  });
});

describe("the delivery log", () => {
  const on1 = [optin(e1, e1), confirm(e1, e1)];

  it("refuses a send to someone who has not turned it on", () => {
    expect(whyNot([], send(e1), 1)).toBe("MSG_NOT_OPTED_IN");
    const s = run(optin(e1, e1));
    expect(whyNot(s.msgLog, send(e1), 2)).toBe("MSG_NOT_OPTED_IN");
  });

  it("queues, then settles: delivered, or failed with a reason code", () => {
    const s = run(...on1, send(e1));
    expect(deliveries(s.msgLog).map((x) => [x.sent.ref, x.state]))
      .toEqual([["MSG-0003", "queued"]]);
    const t = run(...on1, send(e1), { kind: "settle", by: hr, on,
      results: [] });
    expect(deliveries(t.msgLog)[0]).toMatchObject({ state: "delivered",
      reason: "" });
    const u = run(optin(e2, e2, NO_REACH), confirm(e2, e2),
      send(e2, NO_REACH), { kind: "settle", by: hr, on, results: [] });
    expect(deliveries(u.msgLog)[0]).toMatchObject({ state: "failed",
      reason: "demo-unreachable" });
  });

  it("a status read with nothing queued is refused", () => {
    const s = run(...on1);
    expect(whyNot(s.msgLog, { kind: "settle", by: hr, on, results: [] }, 3))
      .toBe("MSG_NOTHING_QUEUED");
  });

  it("a notice type that is off is not sent; a test notice is", () => {
    const off = { id: "demo" as const, unreachable: ["0000"],
      notices: { "payslip-ready": false } };
    const s = run(...on1, { kind: "setting", by: hr, on, setting: off });
    expect(whyNot(s.msgLog, send(e1, PHONE, "payslip-ready"), 4))
      .toBe("MSG_NOTICE_OFF");
    expect(whyNot(s.msgLog, send(e1), 4)).toBeNull();
  });

  it("refuses an amount in the message and a number not confirmed", () => {
    const s = run(...on1);
    const bad = { ...send(e1, PHONE, "payslip-ready"), params:
      { name: "A", month: "93,373.09" } } as MsgDraftEvent;
    expect(whyNot(s.msgLog, bad, 3)).toBe("MSG_PARAM_AMOUNT");
    expect(whyNot(s.msgLog, send(e1, "+971 50 000 0043"), 3))
      .toBe("MSG_NOT_CONSENTED");
  });

  it("is not connected when the setting names a real messaging app", () => {
    const app = { id: "messaging-app" as const, unreachable: [],
      notices: {} };
    const s = run(...on1, { kind: "setting", by: hr, on, setting: app });
    expect(whyNot(s.msgLog, send(e1), 4)).toBe("MSG_NOT_CONNECTED");
    expect(whyNot(s.msgLog, optin(gm, gm), 4))
      .toBe("MSG_CHANNEL_NOT_DEMO");
  });

  it("holds no amount, password or full phone in its audit lines", () => {
    let s = { ...INITIAL } as DemoState;
    const lines: string[] = [];
    for (const e of [...[optin(e1, e1), confirm(e1, e1),
      send(e1, PHONE, "payslip-ready"), { kind: "settle" as const,
        by: hr, on, results: [] }, optout(e1, e1)]]) {
      const r = act(s, e);
      expect(r.line).not.toBeNull();
      lines.push(r.line?.summary ?? "");
      s = r.next;
    }
    const all = lines.join("\n");
    expect(all).not.toMatch(/\d[\d,]*\.\d{2}|0042|\+971|password/i);
    expect(JSON.stringify(s.msgLog)).not.toMatch(/\d[\d,]*\.\d{2}/);
  });

  it("a refused step leaves the state as it was", () => {
    const s = { ...INITIAL } as DemoState;
    expect(reduce(s, { type: "msg-log", event: send(e1) })).toBe(s);
  });
});

describe("who may see", () => {
  const seat = (role: string, readOnly = false) => ({ role, readOnly });
  it("HR and the General manager work it; IT and the board do not", () => {
    expect(mayWork(seat("hr"))).toBe(true);
    expect(mayWork(seat("gm"))).toBe(true);
    for (const r of ["it", "manager", "employee"]) {
      expect(mayWork(seat(r))).toBe(false);
    }
    expect(mayWork(seat("hr", true))).toBe(false);
  });

  it("everyone but the read-only board may turn on their own phone", () => {
    for (const r of ["hr", "gm", "it", "manager", "employee"]) {
      expect(mayOptIn(seat(r))).toBe(true);
    }
    expect(mayOptIn(seat("gm", true))).toBe(false);
  });

  it("the setup and log areas are HR and GM and keep IT out", () => {
    for (const a of AREAS.filter((x) => x.section === "setup")) {
      expect([a.id, a.noIt, a.roles]).toEqual([a.id, true, ["hr", "gm"]]);
    }
    expect(AREAS.find((a) => a.id === "me.messaging")?.roles)
      .toBeUndefined();
  });
});

const OWN = join(__dirname, "..", "..", "src", "messaging-channel");
const file = (n: string): string => readFileSync(join(OWN, n), "utf8");
const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();
const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
  string]][];

describe("the words", () => {
  it("have English and Arabic for every key, with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === ""]).toEqual([key, false]);
      expect([key, ar.trim() === ""]).toEqual([key, false]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
    }
  });

  it("every refusal code has a sentence", () => {
    for (const c of ["MSG_ONLY_SELF", "MSG_PHONE_NOT_DEMO",
      "MSG_PARAM_AMOUNT", "MSG_CONFIRM_MISMATCH", "MSG_NOT_CONNECTED"]) {
      expect(say("en", `why.${c}` as WordKey)).not.toBe("");
    }
  });

  it("say the channel is a demo, claim no vendor and no approval", () => {
    expect(say("en", "c.demo"))
      .toBe("Demo channel: nothing is sent to anyone");
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/whatsapp|telegram|signal|sms\b|twilio/i);
    expect(all).not.toMatch(/\bapprov|compliant|certified|keka/i);
    expect(all).toMatch(/messaging app/i);
  });

  it("are marked for native review", () => {
    for (const f of ["words.ts", "why-words.ts", "areas.ts"]) {
      expect(file(f)).toMatch(/NEEDS NATIVE REVIEW/);
    }
  });

  it("the module uses no real clock and no randomness", () => {
    const code = readdirSync(OWN).filter((f) => /\.tsx?$/.test(f))
      .map(file).join("\n");
    expect(code).not.toMatch(/Date\.now|new Date\(|Math\.random/);
    expect(code).not.toMatch(/Zarqan|Keka/);
  });
});
