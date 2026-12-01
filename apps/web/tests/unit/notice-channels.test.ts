import { describe, expect, it } from "vitest";
import {
  NC_CONSENT_VERSION,
  NC_DEFAULT_SETTING,
  type NcChannelId,
  type NcKind,
} from "@payroll/engine";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { seatHolders } from "../../src/demo/seats";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import type { LeaveAdvance } from "../../src/leaveadv/model";
import { ar } from "../../src/i18n/ar";
import { en } from "../../src/i18n/en";
import { AREAS } from "../../src/notice-channels/areas";
import {
  companyOn,
  consentOf,
  deliveries,
  type NcDraft,
} from "../../src/notice-channels/model";
import { whyNot } from "../../src/notice-channels/rules";

const src = buildDemoSource();
const d = src.at({});
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const fin = Object.entries(seatHolders(d))
  .find(([, g]) => g.includes("finance_officer"))?.[0] ?? "";
const emp = "emp-010";
const NOW = "2026-12-01T06:00:00.000Z";
const NIGHT = "2026-12-01T19:30:00.000Z";
const MORNING = "2026-12-02T03:00:00.000Z";
const PHONE = "+971 50 000 0042";
const CHAT = "CH-0010";

const act = (s: DemoState, e: NcDraft) => {
  const a = { type: "nc-log" as const, event: e };
  const next = reduce(s, a);
  return { next, line: next === s ? null : auditFor(a, s, d) };
};
const run = (s: DemoState, es: NcDraft[]): DemoState =>
  es.reduce((x, e) => act(x, e).next, s);

/** HR (or the General manager) flips the shared company switch on. */
const switchOn = (s: DemoState, by = hr,
  role: DemoState["role"] = "hr"): DemoState => reduce(s, { type:
  "feature-switch", feature: "notice-channels", on: true, by, role, at: NOW });
const optin = (who: string, channel: NcChannelId, address: string,
  by = who): NcDraft => ({ kind: "optin", by, on: NOW, employee: who,
  channel, address });
const confirm = (who: string, channel: NcChannelId, typed: string,
  by = who): NcDraft => ({ kind: "confirm", by, on: NOW, employee: who,
  channel, version: NC_CONSENT_VERSION, typed });
const send = (who: string, channel: NcChannelId, mkind: NcKind,
  extra: Partial<Extract<NcDraft, { kind: "send" }>> = {}, on = NOW)
  : NcDraft => ({ kind: "send", by: hr, on, employee: who, channel,
  mkind, ref: "", to: "", params: mkind === "test-notice" ? { name: "A" }
    : mkind === "payslip-ready" || mkind === "pay-paid"
      ? { name: "A", month: "2026-11" } : { name: "A", ref: "LA-0001" },
  held: null, subject: null, seat: null, ...extra });
const leave = { name: "A", from: "2026-12-03", to: "2026-12-07" };

const item = (signs: (null | { by: string; on: string })[]): LeaveAdvance =>
  ({ id: "LA-0001", employeeId: emp, by: emp, on: "2026-11-20",
    from: "2026-12-20", to: "2026-12-27", amount: 1000, months: 1,
    reason: "Family visit", chain: "hr-finance-gm", cap: 0,
    firstMonth: "2026-12", signs, declined: null, withdrawn: null,
    paid: null }) as unknown as LeaveAdvance;

const withItem = (signs: (null | { by: string; on: string })[]): DemoState =>
  ({ ...INITIAL, leaveAdv: { ...INITIAL.leaveAdv, items: [item(signs)] } });

const HR_DONE = [{ by: hr, on: "2026-11-21T09:00" }, null, null];

describe("the switch is off by default", () => {
  it("starts off, with nothing sent", () => {
    expect(companyOn(INITIAL)).toBe(false);
    expect(whyNot(INITIAL, send(emp, "sms-demo", "test-notice"), 1))
      .toBe("NC_OFF");
  });

  it("HR turns it on on the shared switch; an employee cannot", () => {
    expect(switchOn(INITIAL).featureOn["notice-channels"]).toBe(true);
    expect(switchOn(INITIAL, emp, "employee").featureOn["notice-channels"])
      .toBe(false);
  });

  it("reads the company on-state from featureOn, not from the log", () => {
    expect(companyOn(switchOn(INITIAL))).toBe(true);
    // Saving routing and quiet hours writes no switch of its own.
    const saved = act(INITIAL, { kind: "setting", by: hr, on: NOW,
      setting: { routes: NC_DEFAULT_SETTING.routes,
        quiet: NC_DEFAULT_SETTING.quiet } }).next;
    expect(companyOn(saved)).toBe(false);
    expect(whyNot(saved, send(emp, "sms-demo", "test-notice"), 2))
      .toBe("NC_OFF");
  });
});

describe("each person turns on their own connector", () => {
  const s0 = switchOn(INITIAL);

  it("HR cannot turn a connector on for someone else", () => {
    expect(whyNot(s0, optin(emp, "chat-tool-a", CHAT, hr), 2))
      .toBe("NC_NOT_YOURS");
  });

  it("a wrong confirmation changes nothing", () => {
    const s1 = run(s0, [optin(emp, "chat-tool-a", CHAT)]);
    expect(act(s1, confirm(emp, "chat-tool-a", "9999")).line).toBeNull();
    expect(consentOf(s1.noticeChannels.log, emp, "chat-tool-a").state)
      .toBe("pending");
  });

  it("the right last four turns it on, and the person turns it off", () => {
    const s1 = run(s0, [optin(emp, "chat-tool-a", CHAT),
      confirm(emp, "chat-tool-a", "0010")]);
    expect(consentOf(s1.noticeChannels.log, emp, "chat-tool-a").state)
      .toBe("on");
    const s2 = run(s1, [{ kind: "optout", by: emp, on: NOW, employee: emp,
      channel: "chat-tool-a" }]);
    expect(consentOf(s2.noticeChannels.log, emp, "chat-tool-a").state)
      .toBe("off");
  });
});

describe("sending is refused unless the rules allow it", () => {
  const s0 = switchOn(INITIAL);

  it("refuses a person who has not turned the connector on", () => {
    expect(whyNot(s0, send(emp, "sms-demo", "test-notice"), 2))
      .toBe("NC_NOT_OPTED_IN");
  });

  it("refuses a payslip link to a chat tool", () => {
    const s1 = run(s0, [optin(emp, "chat-tool-a", CHAT),
      confirm(emp, "chat-tool-a", "0010")]);
    expect(whyNot(s1, send(emp, "chat-tool-a", "payslip-ready"), 3))
      .toBe("NC_CHANNEL_REFUSED");
  });

  it("gives a payslip an app link, never an amount", () => {
    const s1 = run(s0, [optin(emp, "messaging-app-demo", PHONE),
      confirm(emp, "messaging-app-demo", "0042")]);
    const r = act(s1, send(emp, "messaging-app-demo", "payslip-ready"));
    expect(r.line).not.toBeNull();
    const log = r.next.noticeChannels.log;
    const last = log[log.length - 1];
    expect(last?.kind).toBe("send");
    expect(r.line?.summary).not.toMatch(/AED|\d,\d{3}|\d\.\d{2}/);
  });
});

describe("quiet hours hold a notice and release it when due", () => {
  const s0 = run(switchOn(INITIAL), [
    optin(emp, "messaging-app-demo", PHONE),
    confirm(emp, "messaging-app-demo", "0042")]);

  it("holds a notice sent at 23:30 UAE time, until 07:00", () => {
    const s1 = run(s0, [send(emp, "messaging-app-demo", "leave-booked",
      { params: leave }, NIGHT)]);
    const [row] = deliveries(s1.noticeChannels.log);
    expect(row?.state).toBe("held");
    expect(row?.until).toBe("2026-12-02T07:00+04:00");
  });

  it("does not release it before its time, and releases it after", () => {
    const s1 = run(s0, [send(emp, "messaging-app-demo", "leave-booked",
      { params: leave }, NIGHT)]);
    const early = { kind: "settle" as const, by: hr, on: NOW, results: [] };
    expect(act(s1, early).line).toBeNull();
    const late = { kind: "settle" as const, by: hr, on: MORNING, results: [] };
    const s2 = act(s1, late).next;
    expect(deliveries(s2.noticeChannels.log)[0]?.state).toBe("delivered");
  });
});

describe("a sign-off request is answered from the message", () => {
  const base = withItem(HR_DONE);
  const s0 = run(switchOn(base), [
    optin(fin, "chat-tool-a", CHAT.replace("0010", "0026")),
    confirm(fin, "chat-tool-a", "0026"),
    optin(gm, "chat-tool-a", "CH-0001"), confirm(gm, "chat-tool-a", "0001")]);

  it("the request goes to the Finance seat holder who is next", () => {
    const req = send(fin, "chat-tool-a", "signoff-request", {
      subject: "LA-0001", seat: "finance",
      params: { name: "F", ref: "LA-0001" },
    });
    expect(whyNot(s0, req, 2)).toBeNull();
    const out = act(s0, req).next;
    expect(out.noticeChannels.log.some((e) => e.kind === "send" &&
      e.mkind === "signoff-request")).toBe(true);
  });

  it("refuses a request to a seat that is not next, and changes nothing",
    () => {
      const req = send(gm, "chat-tool-a", "signoff-request", {
        subject: "LA-0001", seat: "gm", params: { name: "G", ref: "LA-0001" },
      });
      expect(whyNot(s0, req, 2)).toBe("NC_WRONG_SEAT");
      expect(act(s0, req).next).toBe(s0);
    });

  it("reply 1 from the Finance seat signs off as the chain's own step", () => {
    const req = send(fin, "chat-tool-a", "signoff-request", {
      subject: "LA-0001", seat: "finance",
      params: { name: "F", ref: "LA-0001" },
    });
    const s1 = act(s0, req).next;
    const reply = { kind: "reply" as const, by: fin, on: NOW, employee: fin,
      channel: "chat-tool-a" as const, text: "1", step: null, subject: null,
      ref: "", code: null };
    const r = act(s1, reply);
    const signs = r.next.leaveAdv.items[0]?.signs;
    expect(signs?.[1]?.by).toBe(fin);
    expect(r.line?.action).toBe("pay.leave-advance-signed");
    const logged = r.next.noticeChannels.log.at(-1);
    expect(logged?.kind === "reply" && logged.code).toBeNull();
  });

  it("a reply out of turn is refused with a code, and the chain holds",
    () => {
      const req = send(fin, "chat-tool-a", "signoff-request", {
        subject: "LA-0001", seat: "finance", params: { name: "F",
          ref: "LA-0001" },
      });
      const s1 = act(s0, req).next;
      const once = act(s1, { kind: "reply", by: fin, on: NOW, employee: fin,
        channel: "chat-tool-a", text: "1", step: null, subject: null, ref: "",
        code: null }).next;
      const twice = act(once, { kind: "reply", by: fin, on: NOW, employee: fin,
        channel: "chat-tool-a", text: "1", step: null, subject: null, ref: "",
        code: null });
      const logged = twice.next.noticeChannels.log.at(-1);
      expect(logged?.kind === "reply" && logged.code).toBe("NC_WRONG_SEAT");
      expect(twice.next.leaveAdv.items[0]?.signs[2]).toBeNull();
      expect(twice.line?.action).toBe("people.notice-reply-refused");
    });

  it("an unknown reply is refused and nothing moves", () => {
    const req = send(fin, "chat-tool-a", "signoff-request", {
      subject: "LA-0001", seat: "finance",
      params: { name: "F", ref: "LA-0001" },
    });
    const s1 = act(s0, req).next;
    const r = act(s1, { kind: "reply", by: fin, on: NOW, employee: fin,
      channel: "chat-tool-a", text: "yes please", step: null, subject: null,
      ref: "", code: null });
    const logged = r.next.noticeChannels.log.at(-1);
    expect(logged?.kind === "reply" && logged.code)
      .toBe("NC_REPLY_UNKNOWN");
    expect(r.next.leaveAdv.items[0]?.signs[1]).toBeNull();
  });
});

describe("the catalogue and the areas", () => {
  it("English and Arabic have the same keys", () => {
    expect(Object.keys(ar.noticeChannels).sort())
      .toEqual(Object.keys(en.noticeChannels).sort());
  });

  it("the three pages are in Setup, the log and Me", () => {
    expect(AREAS.map((a) => a.id)).toEqual(["setup.notice-channels",
      "setup.notice-channels-log", "me.notice-channels"]);
    expect(AREAS[0]?.route).toEqual({ section: "notice-channels",
      rest: ["setup"] });
  });
});
