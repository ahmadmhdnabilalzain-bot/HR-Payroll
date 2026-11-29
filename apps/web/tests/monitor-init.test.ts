import { describe, expect, it, vi } from "vitest";
import { startMonitor } from "../src/monitor/init";

describe("web error reporting", () => {
  it("is off with no DSN: returns false, loads no SDK", async () => {
    const load = vi.fn();
    vi.doMock("@payroll/monitor/browser", () => {
      load();
      return { initBrowserMonitor: () => true };
    });
    expect(await startMonitor({})).toBe(false);
    expect(await startMonitor({ VITE_MONITOR_DSN: "" })).toBe(false);
    expect(await startMonitor({ VITE_MONITOR_DSN: "nonsense" })).toBe(false);
    expect(load).not.toHaveBeenCalled();
    vi.doUnmock("@payroll/monitor/browser");
  });

  it("with a DSN it starts the browser monitor with the amount masker",
    async () => {
      const init = vi.fn(() => true);
      vi.doMock("@payroll/monitor/browser", () => ({
        initBrowserMonitor: init }));
      const env = { VITE_MONITOR_DSN: "https://k@glitch.example/1" };
      expect(await startMonitor(env)).toBe(true);
      const call = init.mock.calls[0] as unknown as [unknown,
        { scrub: { textMasks: ((s: string) => string)[] } }];
      const [mask] = call[1].scrub.textMasks;
      expect(mask?.("paid AED 1,250.00 net")).not.toContain("1,250");
      vi.doUnmock("@payroll/monitor/browser");
    });
});
