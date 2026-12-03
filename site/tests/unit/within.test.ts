import { describe, expect, it, vi } from "vitest";
import { LATE, within } from "../../src/lib/within";

describe("within", () => {
  it("answers with the result when the work finishes in time", async () => {
    expect(await within(Promise.resolve(7), 50)).toBe(7);
  });

  it("answers LATE when the work never finishes, and leaves no timer behind", async () => {
    vi.useFakeTimers();
    const pending = within(new Promise(() => {}), 1000);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await pending).toBe(LATE);
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });

  it("passes a failure on and clears its timer", async () => {
    vi.useFakeTimers();
    await expect(within(Promise.reject(new Error("no")), 1000)).rejects.toThrow("no");
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });
});
