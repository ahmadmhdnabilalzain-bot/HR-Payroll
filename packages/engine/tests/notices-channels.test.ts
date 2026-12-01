import { describe, expect, it } from "vitest";
import {
  NC_CHANNELS,
  NC_CHANNEL_IDS,
  NC_DEFAULT_ROUTES,
  NC_DEFAULT_SETTING,
  NC_KINDS,
  NC_PARAMS,
  acceptsKind,
  shiftDays,
  bodyWhy,
  confirmMatches,
  hasMoneyToken,
  heldUntil,
  isDue,
  parseReply,
  prepareNotice,
  statusFor,
  uaeStamp,
  whyNotOptin,
  whyNotOptout,
  whyNotRoute,
  type NcChannelId,
  type NcIntent,
  type NcKind,
} from "../src/notices";

const NAMES = {
  "chat-tool-a": "Chat tool A",
  "chat-tool-b": "Chat tool B",
  "messaging-app-demo": "Messaging app (Demo connector)",
  "sms-demo": "SMS (Demo connector)",
} as const;

const intent = (kind: NcKind, channel: NcChannelId, seq = 1,
  params: Record<string, string> = {}, to?: string): NcIntent => ({
  kind, channel, seq,
  to: to ?? (channel === "messaging-app-demo" || channel === "sms-demo"
    ? "+971 50 000 0001" : "CH-0001"),
  params: { name: "Layla Demo", ...params },
});

describe("the four Demo connectors", () => {
  it("has exactly four, with the exact labels", () => {
    expect(NC_CHANNEL_IDS).toHaveLength(4);
    for (const id of NC_CHANNEL_IDS) {
      expect(NC_CHANNELS[id].name).toBe(NAMES[id]);
      expect(NC_CHANNELS[id].simulated).toBe(true);
    }
  });

  it("classes two chat tools, a messaging app and SMS", () => {
    expect(NC_CHANNELS["chat-tool-a"].kind).toBe("chat");
    expect(NC_CHANNELS["chat-tool-b"].kind).toBe("chat");
    expect(NC_CHANNELS["messaging-app-demo"].kind).toBe("messaging");
    expect(NC_CHANNELS["sms-demo"].kind).toBe("sms");
  });

  it("starts with the switch OFF", () => {
    expect("on" in NC_DEFAULT_SETTING).toBe(false);
  });

  it("sends the payslip link only to the messaging app", () => {
    expect(acceptsKind("messaging-app-demo", "payslip-ready")).toBe(true);
    expect(acceptsKind("chat-tool-a", "payslip-ready")).toBe(false);
    expect(acceptsKind("sms-demo", "payslip-ready")).toBe(false);
  });

  it("takes no sign-off request by SMS", () => {
    expect(acceptsKind("sms-demo", "signoff-request")).toBe(false);
    expect(acceptsKind("chat-tool-a", "signoff-request")).toBe(true);
  });
});

describe("routing", () => {
  it("routes payslip-ready to the messaging app and decisions to a chat tool",
    () => {
      expect(NC_DEFAULT_ROUTES["payslip-ready"]).toBe("messaging-app-demo");
      expect(NC_DEFAULT_ROUTES["decision-request"]).toBe("chat-tool-a");
    });

  it("routes every kind to a connector that accepts it", () => {
    for (const k of NC_KINDS) {
      expect(acceptsKind(NC_DEFAULT_ROUTES[k], k)).toBe(true);
    }
  });

  it("refuses a route a connector cannot carry", () => {
    expect(whyNotRoute(NC_DEFAULT_ROUTES, "payslip-ready", "chat-tool-a"))
      .toBe("NC_CHANNEL_REFUSED");
    expect(whyNotRoute(NC_DEFAULT_ROUTES, "pay-paid", "chat-tool-b"))
      .toBe("NC_NOT_ROUTED");
    expect(whyNotRoute(NC_DEFAULT_ROUTES, "pay-paid", "chat-tool-a"))
      .toBeNull();
  });
});

describe("body guard: no salary figures", () => {
  it("rejects separated digits, decimals and long digit runs", () => {
    expect(hasMoneyToken("Pay 12,500 today")).toBe(true);
    expect(hasMoneyToken("Pay 1,250.00")).toBe(true);
    expect(hasMoneyToken("Pay 1250.50")).toBe(true);
    expect(hasMoneyToken("Pay 15000")).toBe(true);
    expect(hasMoneyToken("Pay ١٢٬٥٠٠")).toBe(true);
  });

  it("rejects currency words", () => {
    expect(hasMoneyToken("Your net is 900 AED")).toBe(true);
    expect(hasMoneyToken("Paid in Dirhams")).toBe(true);
    expect(hasMoneyToken("مبلغ 500 درهم")).toBe(true);
  });

  it("refuses an amount parameter by name or by value", () => {
    expect(bodyWhy("Hello", { amount: "x" })).toBe("NC_BODY_AMOUNT");
    expect(bodyWhy("Hello", { name: "Layla", note: "1,200.00" }))
      .toBe("NC_BODY_AMOUNT");
  });

  it("lets a plain name, a month and a leave reference through", () => {
    expect(hasMoneyToken("Hello Layla Demo, leave 2026-11 LA-0001"))
      .toBe(false);
    expect(bodyWhy("Hello", { name: "Layla", month: "2026-11" })).toBeNull();
  });

  it("refuses a prepared message whose params carry a figure", () => {
    const r = prepareNotice(intent("leave-booked", "messaging-app-demo", 1,
      { from: "2026-12-01", to: "AED 900" }));
    expect(r.ok).toBe(false);
  });

  it("refuses an amount named as a parameter at prepare", () => {
    const r = prepareNotice(intent("test-notice", "sms-demo", 1,
      { amount: "900" }));
    expect(r).toEqual({ ok: false, code: "NC_BODY_AMOUNT" });
  });

  it("no body the connectors would send carries a money token", () => {
    for (const k of NC_KINDS) {
      const ch = acceptsKind("messaging-app-demo", k)
        ? "messaging-app-demo" : "chat-tool-a";
      const all: Record<string, string> = { name: "Layla Demo",
        month: "2026-11", from: "2026-12-01", to: "2026-12-05",
        ref: "LA-0001" };
      const params = Object.fromEntries(NC_PARAMS[k].map((p) => [p, all[p]
        ?? ""]));
      const r = prepareNotice(intent(k, ch, 2, params));
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(hasMoneyToken(r.prepared.body.en)).toBe(false);
        expect(hasMoneyToken(r.prepared.body.ar)).toBe(false);
      }
    }
  });
});

describe("prepare", () => {
  it("shows only the last four digits of a phone or chat id", () => {
    const r = prepareNotice(intent("test-notice", "sms-demo", 4));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.prepared.recipient).toBe("...0001");
      expect(r.prepared.wire).not.toContain("+971");
      expect(r.prepared.reference).toBe("NTC-0004");
    }
  });

  it("refuses a real phone number, not a demo one", () => {
    const r = prepareNotice(intent("test-notice", "sms-demo", 1, {},
      "+971 55 123 4567"));
    expect(r).toEqual({ ok: false, code: "NC_ADDRESS_NOT_DEMO" });
  });

  it("refuses a chat tool id in the wrong form", () => {
    const r = prepareNotice(intent("pay-paid", "chat-tool-a", 1, {}, "ali"));
    expect(r).toEqual({ ok: false, code: "NC_ADDRESS_FORMAT" });
  });

  it("gives a payslip an app link that needs sign-in, never an amount",
    () => {
      const r = prepareNotice(intent("payslip-ready", "messaging-app-demo",
        3, { month: "2026-11" }));
      expect(r.ok).toBe(true);
      if (r.ok) {
        expect(r.prepared.link).toBe("app:/payslip/NTC-0003");
        expect(r.prepared.body.en).toContain("sign in");
      }
    });

  it("refuses a missing or unknown parameter", () => {
    expect(prepareNotice(intent("leave-booked", "chat-tool-a", 1,
      { from: "2026-12-01" }))).toEqual({ ok: false,
      code: "NC_PARAM_MISSING" });
    expect(prepareNotice(intent("test-notice", "sms-demo", 1,
      { colour: "red" }))).toEqual({ ok: false, code: "NC_PARAM_UNKNOWN" });
  });

  it("refuses a sequence that is not a whole number", () => {
    expect(prepareNotice(intent("test-notice", "sms-demo", 0)))
      .toEqual({ ok: false, code: "NC_SEQ" });
  });

  it("writes the sign-off request with its reply menu", () => {
    const r = prepareNotice(intent("signoff-request", "chat-tool-a", 5,
      { ref: "LA-0002" }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.prepared.body.en).toContain("Reply 1");
  });
});

describe("demo status", () => {
  it("delivers unless the last four digits are on the demo's list", () => {
    const ok = prepareNotice(intent("test-notice", "sms-demo", 1, {},
      "+971 50 000 0001"));
    const bad = prepareNotice(intent("test-notice", "sms-demo", 2, {},
      "+971 50 000 0000"));
    if (!ok.ok || !bad.ok) throw new Error("prepare failed");
    expect(statusFor(ok.prepared)).toEqual({ reference: "NTC-0001",
      state: "delivered", reason: "" });
    expect(statusFor(bad.prepared)).toEqual({ reference: "NTC-0002",
      state: "failed", reason: "demo-unreachable" });
  });
});

describe("sign-off reply parser", () => {
  it("reads 1 as sign off and 2 as decline", () => {
    expect(parseReply("1")).toEqual({ ok: true, step: "sign" });
    expect(parseReply(" 2 ")).toEqual({ ok: true, step: "decline" });
    expect(parseReply("١")).toEqual({ ok: true, step: "sign" });
  });

  it("refuses anything else with a code", () => {
    expect(parseReply("yes")).toEqual({ ok: false, code: "NC_REPLY_UNKNOWN" });
    expect(parseReply("12")).toEqual({ ok: false, code: "NC_REPLY_UNKNOWN" });
  });
});

describe("opt-in rules", () => {
  const base = { by: "emp-001", employee: "emp-001",
    channel: "chat-tool-a" as const, address: "CH-0001", companyOn: true,
    state: "none" as const };

  it("lets the person turn on their own connector only", () => {
    expect(whyNotOptin(base)).toBeNull();
    expect(whyNotOptin({ ...base, by: "emp-hr" })).toBe("NC_NOT_YOURS");
  });

  it("refuses while the company switch is off", () => {
    expect(whyNotOptin({ ...base, companyOn: false })).toBe("NC_OFF");
  });

  it("refuses a second turn-on while on or pending", () => {
    expect(whyNotOptin({ ...base, state: "on" })).toBe("NC_ALREADY_ON");
    expect(whyNotOptin({ ...base, state: "pending" })).toBe("NC_ALREADY_ON");
  });

  it("lets the person turn off at any time, not HR for them", () => {
    expect(whyNotOptout("emp-001", "emp-001", "on")).toBeNull();
    expect(whyNotOptout("emp-hr", "emp-001", "on")).toBe("NC_NOT_YOURS");
    expect(whyNotOptout("emp-001", "emp-001", "none")).toBe("NC_NOT_OPTED_IN");
  });

  it("confirms by the last four characters of the address", () => {
    expect(confirmMatches("+971 50 000 0001", "0001")).toBe(true);
    expect(confirmMatches("CH-0001", "0001")).toBe(true);
    expect(confirmMatches("CH-0001", "0002")).toBe(false);
  });
});

describe("quiet hours in the company's clock", () => {
  const night = { from: "21:00", to: "07:00" };

  it("converts UTC to UAE time", () => {
    expect(uaeStamp("2026-12-01T20:30:00.000Z"))
      .toBe("2026-12-02T00:30+04:00");
  });

  it("holds a notice inside the window until the window ends", () => {
    // 23:30 in Dubai on 1 Dec, which is 19:30Z.
    expect(heldUntil("2026-12-01T19:30:00.000Z", night))
      .toBe("2026-12-02T07:00+04:00");
  });

  it("holds an early-morning notice until the same morning", () => {
    // 05:00 in Dubai on 2 Dec, which is 01:00Z.
    expect(heldUntil("2026-12-02T01:00:00.000Z", night))
      .toBe("2026-12-02T07:00+04:00");
  });

  it("does not hold a notice in the working day", () => {
    // 10:00 in Dubai, which is 06:00Z.
    expect(heldUntil("2026-12-01T06:00:00.000Z", night)).toBeNull();
  });

  it("releases a held notice when the demo clock reaches its end", () => {
    const until = "2026-12-02T07:00+04:00";
    expect(isDue(until, "2026-12-02T02:59:00.000Z")).toBe(false);
    expect(isDue(until, "2026-12-02T03:00:00.000Z")).toBe(true);
  });

  it("moves dates across month and year ends", () => {
    expect(shiftDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(shiftDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});
