import { describe, expect, it } from "vitest";
import {
  NOTIFY_EMAIL_INITIAL,
  queueNotice,
  reduceNotifyEmail,
  type NotifyEmailAction,
  type NotifyEmailSlice,
  type SendItem,
  type Stamp,
} from "../../src/notify/email/state";
import { nextDay, quietRelease } from "../../src/notify/email/quiet";

const by: Stamp = { who: "Hana", role: "HR", on: "2026-11-30" };
const run = (s: NotifyEmailSlice, ...a: NotifyEmailAction[]) =>
  a.reduce((x, y) => reduceNotifyEmail(x, y), s);
const item = (over: Partial<SendItem> = {}): SendItem => ({
  kind: "leave-booked", employeeId: "e1", to: "e1@zarqan.example",
  params: { name: "E", from: "2026-12-01", to: "2026-12-02" },
  day: "2026-11-30", at: "10:00", ...over });
const on = (s: NotifyEmailSlice) => run(s, { type: "notify-email-setting",
  by, change: { t: "enabled", on: true } });
const optIn = (s: NotifyEmailSlice) => run(s, { type: "notify-email-pref",
  by, employeeId: "e1", change: { t: "opt", kind: "leave-booked",
    on: true } });
const last = (s: NotifyEmailSlice) => s.notifyEmail.log[0]!;

describe("quiet hours", () => {
  const q = { enabled: true, start: "22:00", end: "07:00" };
  it("holds inside the window and crosses midnight", () => {
    expect(quietRelease("2026-11-30", "23:00", q))
      .toEqual({ day: "2026-12-01", at: "07:00" });
    expect(quietRelease("2026-11-30", "05:00", q))
      .toEqual({ day: "2026-11-30", at: "07:00" });
    expect(quietRelease("2026-11-30", "10:00", q)).toBeNull();
    expect(quietRelease("2026-11-30", "23:00", { ...q, enabled: false }))
      .toBeNull();
  });
  it("rolls months and leap days", () => {
    expect(nextDay("2026-12-31")).toBe("2027-01-01");
    expect(nextDay("2028-02-28")).toBe("2028-02-29");
  });
});

describe("notify-email slice", () => {
  it("is off by default and skips with company-disabled", () => {
    const s = run(NOTIFY_EMAIL_INITIAL,
      { type: "notify-email-batch", by, items: [item()] });
    expect(last(s)).toMatchObject({ state: "skipped",
      reason: "company-disabled", reference: "EML-0001" });
  });
  it("needs an opt-in and a kind that is on", () => {
    let s = on(NOTIFY_EMAIL_INITIAL);
    s = run(s, { type: "notify-email-batch", by, items: [item()] });
    expect(last(s).reason).toBe("no-opt-in");
    s = run(optIn(s), { type: "notify-email-setting", by,
      change: { t: "kind", kind: "leave-booked", on: false } },
    { type: "notify-email-batch", by, items: [item()] });
    expect(last(s).reason).toBe("channel-off");
  });
  it("delivers, fails an unreachable address, keeps no body", () => {
    let s = optIn(on(NOTIFY_EMAIL_INITIAL));
    s = run(s, { type: "notify-email-batch", by, items: [item()] });
    expect(last(s)).toMatchObject({ state: "delivered", reason: "" });
    expect(JSON.stringify(last(s))).not.toContain("Hello");
    s = run(s, { type: "notify-email-pref", by, employeeId: "e1",
      change: { t: "address", address: "x@demo-unreachable.example" } },
    { type: "notify-email-batch", by, items: [item()] });
    expect(last(s)).toMatchObject({ state: "failed",
      reason: "demo-unreachable", seq: 2 });
  });
  it("holds in quiet hours and settles later; tests skip the hold", () => {
    let s = optIn(on(NOTIFY_EMAIL_INITIAL));
    s = run(s, { type: "notify-email-batch", by,
      items: [item({ at: "23:30" })] });
    expect(last(s)).toMatchObject({ state: "queued",
      reason: "quiet-hours", holdUntil: "2026-12-01T07:00" });
    s = run(s, { type: "notify-email-settle", by, day: "2026-12-01",
      at: "06:00" });
    expect(last(s).state).toBe("queued");
    s = run(s, { type: "notify-email-settle", by, day: "2026-12-01",
      at: "07:00" });
    expect(last(s)).toMatchObject({ state: "delivered", reason: "" });
    s = run(s, { type: "notify-email-test", by, item: item({
      kind: "test-notice", params: { name: "E" }, at: "23:30" }) });
    expect(last(s).state).toBe("delivered");
  });
  it("refuses a money parameter and records the code", () => {
    const s = run(optIn(on(NOTIFY_EMAIL_INITIAL)),
      { type: "notify-email-batch", by, items: [item({
        params: { name: "E", from: "a", to: "b", amount: "1" }
      })] });
    expect(last(s)).toMatchObject({ state: "skipped",
      reason: "money-param" });
  });
  it("queueNotice builds a batch from the person's own address", () => {
    const s = run(NOTIFY_EMAIL_INITIAL, { type: "notify-email-pref", by,
      employeeId: "e1", change: { t: "address", address: "m@b.example" } });
    const a = queueNotice(s, "test-notice", "e1", { name: "E" },
      { address: "d@b.example", day: "2026-11-30" });
    expect(a.type).toBe("notify-email-batch");
    if (a.type === "notify-email-batch") {
      expect(a.items[0]!.to).toBe("m@b.example");
    }
  });
});
