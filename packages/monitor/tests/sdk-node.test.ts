import * as Sentry from "@sentry/node";
import { afterEach, describe, expect, it } from "vitest";
import {
  closeServerMonitor,
  initServerMonitor,
  reportServerError,
  serverMonitorActive,
} from "../src/node";

const DSN = "https://publickey@glitch.example/1";

function capture() {
  const sent: string[] = [];
  const transport = () => ({
    send: async (envelope: unknown) => {
      sent.push(JSON.stringify(envelope));
      return {};
    },
    flush: async () => true,
  });
  return { sent, transport };
}

afterEach(async () => { await closeServerMonitor(); });

describe("off by default", () => {
  it("with no DSN nothing starts and nothing is sent", async () => {
    const { sent, transport } = capture();
    expect(initServerMonitor({}, { transport })).toBe(false);
    expect(serverMonitorActive()).toBe(false);
    reportServerError(new Error("AED 5,000"), { requestId: "r1" });
    Sentry.captureException(new Error("direct call, still nothing"));
    await Sentry.flush(500);
    expect(sent).toEqual([]);
    expect(Sentry.getClient()).toBeUndefined();
  });
});

describe("on, with a DSN", () => {
  it("sends one scrubbed event with the request id", async () => {
    const { sent, transport } = capture();
    expect(initServerMonitor({ MONITOR_DSN: DSN, MONITOR_TENANT: "acme",
      MONITOR_RELEASE: "abc1234" }, { transport })).toBe(true);
    Sentry.addBreadcrumb({ message: "user fatima@bank.example paid " +
      "AED 12,500", data: { iban: "AE070331234567890123456" } });
    Sentry.setUser({ id: "u-42", email: "fatima@bank.example",
      ip_address: "10.9.8.7" });
    Sentry.setExtra("salary", "AED 12,500.00");
    Sentry.setContext("employee", { name: "Fatima Al Mansoori" });
    const rid = "3f2b8c1e-9d4a-4b6e-8a1f-0c7d5e2a9b34";
    reportServerError(new Error("Cannot pay 'Fatima Al Mansoori' " +
      "AED 12,500.00 to AE070331234567890123456 hrk_9f8e7d6c5b4a3210"),
    { requestId: rid, route: "/v1/pay-runs/:id", routeId: "approvePayRun",
      userId: "u-42" });
    await Sentry.flush(2000);
    const events = sent.filter((s) => s.includes('"exception"'));
    expect(events).toHaveLength(1);
    const body = events[0]!;
    for (const bad of ["Fatima", "12,500", "AE0703", "hrk_9f8e", "u-42",
      "10.9.8.7", "bank.example", "salary", "breadcrumbs", "ip_address"]) {
      expect(body, bad).not.toContain(bad);
    }
    expect(body).toContain(rid);
    expect(body).toContain("/v1/pay-runs/:id");
    expect(body).toContain("approvePayRun");
    expect(body).toContain('"tenant":"acme"');
    expect(body).toContain('"release":"abc1234"');
    expect(body).toContain("Cannot pay <str>");
  });

  it("a scrubber failure drops the event (nothing is sent)", async () => {
    const { sent, transport } = capture();
    const drops: string[] = [];
    initServerMonitor({ MONITOR_DSN: DSN }, { transport,
      onDrop: (r) => drops.push(r),
      scrub: { textMasks: [() => { throw new Error("scrubber broke"); }] } });
    reportServerError(new Error("AED 5,000 for Fatima"),
      { requestId: "r2" });
    await Sentry.flush(2000);
    expect(sent.filter((s) => s.includes('"exception"'))).toEqual([]);
    expect(drops).toEqual(["Error"]);
  });

  it("the same error caught twice is reported once", async () => {
    const { sent, transport } = capture();
    initServerMonitor({ MONITOR_DSN: DSN }, { transport });
    const err = new Error("same failure");
    const requestId = "3f2b8c1e-9d4a-4b6e-8a1f-0c7d5e2a9b34";
    reportServerError(err, { requestId });
    reportServerError(err, { requestId });
    await Sentry.flush(2000);
    expect(sent.filter((s) => s.includes('"exception"'))).toHaveLength(1);
  });

  it("sampling at 0 sends nothing", async () => {
    const { sent, transport } = capture();
    initServerMonitor({ MONITOR_DSN: DSN, MONITOR_ERROR_SAMPLE_RATE: "0" },
      { transport });
    reportServerError(new Error("x"), { requestId: "r3" });
    await Sentry.flush(500);
    expect(sent.filter((s) => s.includes('"exception"'))).toEqual([]);
  });
});
