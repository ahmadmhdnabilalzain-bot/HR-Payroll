// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isSettled,
  readDomSnapshot,
  settleGaps,
} from "../../e2e/leak-settle";
import { findMoney } from "../../src/ui/moneyScan";

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("leak-settle predicate", () => {
  it("settles only with no loading, a heading and a quiet network", () => {
    const ok = { loadingVisible: false, hasHeading: true,
      networkIdle: true };
    expect(isSettled(ok)).toBe(true);
    expect(settleGaps(ok)).toEqual([]);
  });

  it("names what is still loading", () => {
    expect(settleGaps({ loadingVisible: true, hasHeading: true,
      networkIdle: true })).toEqual(["a loading skeleton or Loading state"]);
    expect(settleGaps({ loadingVisible: false, hasHeading: true,
      networkIdle: false })).toEqual(["network still busy (lazy chunks)"]);
  });

  it("rejects a route with no heading", () => {
    document.body.innerHTML = "<main><p>Net pay</p></main>";
    const dom = readDomSnapshot();
    expect(dom.hasHeading).toBe(false);
    expect(isSettled({ ...dom, networkIdle: true })).toBe(false);
    expect(settleGaps({ ...dom, networkIdle: true }))
      .toEqual(["no h1 heading"]);
  });

  it("is not settled while Loading shows, then finds the amount", () => {
    vi.useFakeTimers();
    document.body.innerHTML = "<h1>Pay run</h1><main><div id=\"slot\">" +
      "<div role=\"status\" aria-busy=\"true\">" +
      "<span class=\"visually-hidden\">Loading the pay run</span>" +
      "</div></div></main>";
    const slot = document.getElementById("slot");
    setTimeout(() => {
      if (slot !== null) slot.innerHTML = "<p>Net pay AED 5,000</p>";
    }, 200);

    const loading = readDomSnapshot();
    expect(loading.loadingVisible).toBe(true);
    expect(isSettled({ ...loading, networkIdle: true })).toBe(false);

    vi.advanceTimersByTime(200);

    const done = readDomSnapshot();
    expect(done.loadingVisible).toBe(false);
    expect(isSettled({ ...done, networkIdle: true })).toBe(true);
    const text = document.body.textContent ?? "";
    expect(findMoney(text).length).toBeGreaterThan(0);
    expect(findMoney("Loading the pay run")).toEqual([]);
  });

  it("treats a bare Loading line as loading too", () => {
    document.body.innerHTML = "<h1>Leave</h1><main><p>Loading</p></main>";
    expect(readDomSnapshot().loadingVisible).toBe(true);
  });
});
