// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ProgressLine } from "../../src/ui/ProgressLine";
import { beginWork, trackWork } from "../../src/ui/work";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const line = () => render(<LocaleProvider><ProgressLine /></LocaleProvider>)
  .container.querySelector("[role=progressbar]") as HTMLElement;

describe("ProgressLine", () => {
  it("shows within 100 ms of work starting and hides when it ends", () => {
    vi.useFakeTimers();
    const el = line();
    expect(el.getAttribute("data-on")).toBeNull();
    let end = (): void => undefined;
    act(() => { end = beginWork(); });
    act(() => { vi.advanceTimersByTime(99); });
    expect(el.getAttribute("data-on")).toBe("true");
    act(() => end());
    expect(el.getAttribute("data-on")).toBeNull();
  });

  it("never flashes for work that ends at once", () => {
    vi.useFakeTimers();
    const el = line();
    act(() => { beginWork()(); });
    act(() => { vi.advanceTimersByTime(200); });
    expect(el.getAttribute("data-on")).toBeNull();
  });

  it("stays on until the last of two pieces of work ends", async () => {
    vi.useFakeTimers();
    const el = line();
    let release = (): void => undefined;
    const slow = new Promise<void>((r) => { release = r; });
    let end = (): void => undefined;
    act(() => { end = beginWork(); void trackWork(slow); });
    act(() => { vi.advanceTimersByTime(100); });
    act(() => end());
    expect(el.getAttribute("data-on")).toBe("true");
    await act(async () => { release(); await slow; });
    expect(el.getAttribute("data-on")).toBeNull();
  });
});
