import { describe, expect, it } from "vitest";
import {
  SMS_MAX_ATTEMPTS,
  canCheck,
  canSend,
  enteredCode,
  initialSms,
  isTicking,
  smsAudit,
  smsReducer,
  type SmsState,
} from "../../src/shell/sms-state";
import { en } from "../../src/i18n/en";
import { ar } from "../../src/i18n/ar";
import { createT } from "../../src/i18n/t";
import {
  checkDemoCode,
  demoCode,
  demoLastCode,
  newDemoCode,
  type DemoCode,
} from "../../src/shell/sms-demo";

const sentState = (over: Partial<SmsState> = {}): SmsState => ({
  ...smsReducer(initialSms, { type: "sent", challengeId: "c1",
    sentTo: "+971 50 *** 0123", resendAfterSeconds: 30,
    expiresInSeconds: 300 }),
  ...over,
});

const typed = (s: SmsState, code: string): SmsState =>
  [...code].reduce((acc, value, index) =>
    smsReducer(acc, { type: "digit", index, value }), s);

const ticks = (s: SmsState, n: number): SmsState =>
  Array.from({ length: n }).reduce<SmsState>(
    (acc) => smsReducer(acc, { type: "tick" }), s);

describe("sms reducer: sending", () => {
  it("starts idle with six empty boxes and the switch's default", () => {
    expect(initialSms.phase).toBe("idle");
    expect(initialSms.digits).toEqual(["", "", "", "", "", ""]);
    expect(canSend(initialSms)).toBe(true);
    expect(canCheck(initialSms)).toBe(false);
  });

  it("a sent code clears the boxes and starts the 30-second wait", () => {
    const s = sentState({ digits: ["1", "2", "3", "4", "5", "6"] });
    const again = smsReducer(s, { type: "sent", challengeId: "c2",
      sentTo: "+971 50 *** 0123", resendAfterSeconds: 30,
      expiresInSeconds: 300 });
    expect(again.digits.join("")).toBe("");
    expect(again.resendIn).toBe(30);
    expect(again.attemptsLeft).toBe(SMS_MAX_ATTEMPTS);
  });

  it("refuses a new code during the wait, with a message", () => {
    const s = sentState();
    expect(canSend(s)).toBe(false);
    const r = smsReducer(s, { type: "send" });
    expect(r.error).toBe("resend-soon");
    expect(r.phase).toBe("sent");
  });

  it("allows a new code once the 30 seconds have run", () => {
    const s = ticks(sentState(), 30);
    expect(s.resendIn).toBe(0);
    expect(canSend(s)).toBe(true);
    expect(smsReducer(s, { type: "send" }).phase).toBe("sending");
  });

  it("a failed send goes back to idle with its error", () => {
    const s = smsReducer(initialSms, { type: "send" });
    const r = smsReducer(s, { type: "send-failed" });
    expect(r.phase).toBe("idle");
    expect(r.error).toBe("send-failed");
  });
});

describe("sms reducer: typing", () => {
  it("keeps one digit per box and drops anything but digits", () => {
    const s = typed(sentState(), "4a2");
    expect(s.digits).toEqual(["4", "", "2", "", "", ""]);
  });

  it("takes the last digit typed into a full box", () => {
    const s = smsReducer(typed(sentState(), "5"),
      { type: "digit", index: 0, value: "58" });
    expect(s.digits[0]).toBe("8");
  });

  it("ignores boxes out of range and typing before a code is sent", () => {
    expect(smsReducer(sentState(), { type: "digit", index: 6, value: "1" }))
      .toEqual(sentState());
    expect(smsReducer(initialSms, { type: "digit", index: 0, value: "1" }))
      .toBe(initialSms);
  });

  it("can be checked only with all six digits and a live code", () => {
    expect(canCheck(typed(sentState(), "12345"))).toBe(false);
    expect(canCheck(typed(sentState(), "123456"))).toBe(true);
  });
});

describe("sms reducer: checking", () => {
  it("a right code passes the step", () => {
    const s = smsReducer(typed(sentState(), "123456"),
      { type: "checked", outcome: "ok", attemptsLeft: 5 });
    expect(s.phase).toBe("passed");
    expect(s.error).toBeNull();
  });

  it("a wrong code clears the boxes and shows the tries left", () => {
    const s = smsReducer(typed(sentState(), "000000"),
      { type: "checked", outcome: "wrong", attemptsLeft: 4 });
    expect(s.error).toBe("wrong");
    expect(s.attemptsLeft).toBe(4);
    expect(s.digits.join("")).toBe("");
    expect(canCheck(s)).toBe(false);
  });

  it("a locked code cannot be checked until a new one is sent", () => {
    const s = smsReducer(typed(sentState(), "000000"),
      { type: "checked", outcome: "locked", attemptsLeft: 0 });
    expect(s.error).toBe("locked");
    expect(s.spent).toBe(true);
    expect(canCheck(typed(s, "123456"))).toBe(false);
  });

  it("an expired code is spent with its own message", () => {
    const s = ticks(sentState({ expiresIn: 2 }), 2);
    expect(s.error).toBe("expired");
    expect(s.spent).toBe(true);
    expect(isTicking(s)).toBe(false);
  });

  it("enteredCode reads the six boxes in order", () => {
    expect(enteredCode(typed(sentState(), "007123"))).toBe("007123");
  });
});

describe("sms reducer: timers", () => {
  it("ticks the resend wait and the code life down by a second", () => {
    const s = ticks(sentState(), 1);
    expect(s.resendIn).toBe(29);
    expect(s.expiresIn).toBe(299);
  });

  it("stops ticking when nothing is counting", () => {
    expect(isTicking(initialSms)).toBe(false);
    expect(isTicking(smsReducer(sentState(), { type: "reset" }))).toBe(false);
  });

  it("reset returns to the first screen", () => {
    expect(smsReducer(sentState(), { type: "reset" })).toEqual(initialSms);
  });
});

describe("demo code service", () => {
  it("pads the code to six digits", () => {
    expect(demoCode(() => 0.000123)).toBe("000123");
  });

  it("locks after five wrong codes and never shows the code then", () => {
    let p: DemoCode | null = newDemoCode("d1", "424242");
    let last = { outcome: "none", attemptsLeft: 0, next: p } as ReturnType<
      typeof checkDemoCode>;
    for (let i = 0; i < SMS_MAX_ATTEMPTS; i++) {
      last = checkDemoCode(p, "d1", "000000");
      p = last.next;
    }
    expect(last.outcome).toBe("locked");
    expect(checkDemoCode(p, "d1", "424242").outcome).toBe("locked");
  });

  it("a right code is accepted once and then spent", () => {
    const sent = newDemoCode("d2", "123123");
    expect(demoLastCode(sent)).toBe("123123");
    const first = checkDemoCode(sent, "d2", "123123");
    expect(first.outcome).toBe("ok");
    expect(checkDemoCode(first.next, "d2", "123123").outcome).toBe("none");
    expect(demoLastCode(first.next)).toBeNull();
  });
});

describe("strings and audit lines", () => {
  it("has the same keys in English and Arabic", () => {
    expect(Object.keys(ar.secSignCode).sort())
      .toEqual(Object.keys(en.secSignCode).sort());
  });

  it("fills the slots, and never uses the word approved", () => {
    expect(createT("en")("secSignCode.digit", { n: 3 }))
      .toBe("Digit 3 of six");
    const all = Object.values(en.secSignCode).join(" ").toLowerCase();
    expect(all).not.toContain("approved");
  });

  it("writes an audit line for the switch and for sign-in", () => {
    expect(smsAudit({ kind: "switch-on" }, "Lina").summary)
      .toBe("Lina turned on the mobile code at sign-in.");
    expect(smsAudit({ kind: "verified" }, "Lina").action)
      .toBe("auth.sms-code-verified");
  });
});
