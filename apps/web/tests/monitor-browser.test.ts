import {
  closeBrowserMonitor,
  initBrowserMonitor,
  reportBrowserError,
} from "@payroll/monitor/browser";
import { afterEach, describe, expect, it } from "vitest";
import { maskMoney } from "../src/ui/maskText";

const DSN = "https://publickey@glitch.example/1";

function sink() {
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

afterEach(async () => { await closeBrowserMonitor(); });

describe("browser monitor with the real SDK", () => {
  it("off with no DSN: nothing starts", () => {
    const { sent, transport } = sink();
    expect(initBrowserMonitor({}, { transport })).toBe(false);
    reportBrowserError(new Error("AED 5,000"));
    expect(sent).toEqual([]);
  });

  it("sends a scrubbed event: no url, no amounts, route as pattern",
    async () => {
      const { sent, transport } = sink();
      expect(initBrowserMonitor({ VITE_MONITOR_DSN: DSN,
        VITE_MONITOR_TENANT: "acme" },
      { transport, scrub: { textMasks: [maskMoney] } })).toBe(true);
      reportBrowserError(new Error("Net pay AED 12,500.00 for " +
        "'Fatima Al Mansoori' (fatima@bank.example)"),
      { path: "/people/ahmed-khan/pay?salary=12500", userId: "u-42" });
      const { closeBrowserMonitor: close } =
        await import("@payroll/monitor/browser");
      await close();
      const body = sent.find((s) => s.includes('"exception"')) ?? "";
      expect(body).not.toBe("");
      for (const bad of ["12,500", "Fatima", "bank.example", "u-42",
        "ahmed", "salary", "localhost"]) {
        expect(body, bad).not.toContain(bad);
      }
      expect(body).toContain("/people/:id/pay");
      expect(body).toContain('"tenant":"acme"');
    });
});
