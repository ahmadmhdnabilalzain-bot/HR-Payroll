import { fils } from "@payroll/engine";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  decodeStory,
  encodeStory,
  loadStory,
  OMIT,
  resetStory,
  restartPersistence,
  saveStory,
  STORY_PREFIX,
  storyKey,
  usePersistStory,
} from "../../src/demo/persist";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { memoryFileService } from "../../src/clock/ports";

const start = (): DemoState => ({ ...INITIAL });

/** A story with money in it: a loan (a bigint) and a new hire. */
function told(): DemoState {
  let s: DemoState = { ...start(), role: "hr", signedIn: true,
    meId: "emp-017", hideAmounts: true };
  s = reduce(s, { type: "pay-request", draft: { kind: "loan",
    employeeId: "emp-017", amount: fils(1234500n), months: 6,
    month: "November 2026", effective: null, reason: "rent",
    requestedOn: "2026-10-27", makerId: "emp-028", checkerId: "emp-001" } });
  s = reduce(s, { type: "iban", employeeId: "emp-005",
    value: "AE070331234567890123456" });
  s = reduce(s, { type: "audit-append", entry: { action: "pay.iban-saved",
    area: "pay", actorId: "emp-028", on: "2026-10-27",
    subject: { kind: "employee", id: "emp-005", label: "x" },
    summary: "x saved a bank account for y." } });
  return { ...s, focusIssue: "issue-1", sourcesOpen: true,
    auditTampered: true };
}

beforeEach(() => {
  sessionStorage.clear();
  restartPersistence();
  history.replaceState(null, "", "/");
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the story kept in the tab", () => {
  it("round trips every slice, money included", () => {
    const s = told();
    const back = decodeStory(encodeStory(s), start());
    expect(back).not.toBeNull();
    expect(back!.payRequests[0]!.amount).toBe(fils(1234500n));
    expect(typeof back!.payRequests[0]!.amount).toBe("bigint");
    expect(back!.ibans).toEqual(s.ibans);
    expect(back!.auditAdded).toEqual(s.auditAdded);
    expect(back!.nextPay).toBe(s.nextPay);
    expect(back!.hideAmounts).toBe(true);
  });

  it("leaves out who is signed in, view state and the tamper switch", () => {
    const text = encodeStory(told());
    const top = Object.keys(JSON.parse(text) as object);
    for (const k of OMIT) expect(top).not.toContain(k);
    const back = decodeStory(text, { ...start(), role: "gm" })!;
    expect(back.role).toBe("gm");
    expect(back.signedIn).toBe(false);
    expect(back.meId).toBeNull();
    expect(back.focusIssue).toBeNull();
    expect(back.sourcesOpen).toBe(false);
    expect(back.auditTampered).toBe(false);
    expect(back.auditCheck).toBeNull();
  });

  it("the start state alone round trips and stays small", () => {
    const text = encodeStory(start());
    expect(decodeStory(text, start())).not.toBeNull();
    expect(text.length).toBeLessThan(200_000);
  });

  it("keeps and restores a story through sessionStorage", () => {
    const s = told();
    saveStory(s, start());
    const key = storyKey(start());
    expect(sessionStorage.getItem(key)).not.toBeNull();
    const back = loadStory(start());
    expect(back.payRequests).toEqual(s.payRequests);
    expect(back.auditAdded).toHaveLength(1);
  });

  it("starts clean when nothing was kept", () => {
    expect(loadStory(start()).payRequests).toEqual([]);
  });
});

describe("a copy that cannot be trusted is dropped for the start state", () => {
  const key = (): string => storyKey(start());

  it("a corrupt copy", () => {
    sessionStorage.setItem(key(), "{not json");
    expect(loadStory(start()).payRequests).toEqual([]);
    expect(sessionStorage.getItem(key())).toBeNull();
  });

  it("not an object", () => {
    for (const bad of ["[]", "7", "null", "\"x\""]) {
      sessionStorage.setItem(key(), bad);
      expect(loadStory(start()).payRequests).toEqual([]);
    }
  });

  it("a copy from an older build is not read, and is removed", () => {
    const old = `${STORY_PREFIX}-vold-abc`;
    sessionStorage.setItem(old, encodeStory(told()));
    expect(loadStory(start()).payRequests).toEqual([]);
    expect(sessionStorage.getItem(old)).toBeNull();
  });

  it("all slices or none: a missing slice drops the whole copy", () => {
    const kept = JSON.parse(encodeStory(told())) as Record<string, unknown>;
    delete kept["payRequests"];
    expect(decodeStory(JSON.stringify(kept), start())).toBeNull();
  });

  it("a key the state no longer has drops the whole copy", () => {
    const kept = JSON.parse(encodeStory(told())) as Record<string, unknown>;
    kept["gone"] = 1;
    expect(decodeStory(JSON.stringify(kept), start())).toBeNull();
  });

  it("a value of another kind drops the whole copy", () => {
    const kept = JSON.parse(encodeStory(told())) as Record<string, unknown>;
    kept["payRequests"] = {};
    expect(decodeStory(JSON.stringify(kept), start())).toBeNull();
    kept["payRequests"] = [];
    kept["hideAmounts"] = "yes";
    expect(decodeStory(JSON.stringify(kept), start())).toBeNull();
  });
});

describe("blocked or full storage never breaks the page", () => {
  it("reaching for sessionStorage throws", () => {
    vi.spyOn(window, "sessionStorage", "get").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => saveStory(told(), start())).not.toThrow();
    expect(loadStory(start()).payRequests).toEqual([]);
    expect(() => resetStory(() => undefined)).not.toThrow();
  });

  it("a write that is refused (full) is swallowed", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    expect(() => saveStory(told(), start())).not.toThrow();
  });

  it("a read that throws gives the start state", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(loadStory(start()).payRequests).toEqual([]);
  });
});

describe("reset", () => {
  it("clears the copy, reloads, and stops later writes", () => {
    saveStory(told(), start());
    const reload = vi.fn();
    resetStory(reload);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(storyKey(start()))).toBeNull();
    // The pagehide flush of the page that is leaving writes nothing.
    saveStory(told(), start());
    expect(sessionStorage.getItem(storyKey(start()))).toBeNull();
  });

  it("?reset=1 clears the copy first and takes the word off the address",
    () => {
      saveStory(told(), start());
      history.replaceState(null, "", "/?a=1&reset=1#/people");
      const s = loadStory(start());
      expect(s.payRequests).toEqual([]);
      expect(sessionStorage.getItem(storyKey(start()))).toBeNull();
      expect(location.search).toBe("?a=1");
      expect(location.hash).toBe("#/people");
    });

  it("after ?reset=1 the story is kept again from the next change", () => {
    history.replaceState(null, "", "/?reset=1");
    loadStory(start());
    expect(location.search).toBe("");
    saveStory(told(), start());
    expect(loadStory(start()).payRequests).toHaveLength(1);
  });
});

describe("writing from the provider", () => {
  it("writes 300 ms after the last change, and not before", () => {
    vi.useFakeTimers();
    const first = start();
    const { rerender } = renderHook(({ s }) => usePersistStory(s),
      { initialProps: { s: first } });
    expect(sessionStorage.length).toBe(0);
    rerender({ s: told() });
    vi.advanceTimersByTime(299);
    expect(sessionStorage.length).toBe(0);
    act(() => { vi.advanceTimersByTime(2); });
    expect(sessionStorage.getItem(storyKey(first))).not.toBeNull();
  });

  it("a change followed by an at-once reload is still kept (pagehide)", () => {
    vi.useFakeTimers();
    const { rerender } = renderHook(({ s }) => usePersistStory(s),
      { initialProps: { s: start() } });
    rerender({ s: told() });
    expect(sessionStorage.length).toBe(0);
    act(() => { window.dispatchEvent(new Event("pagehide")); });
    expect(sessionStorage.length).toBe(1);
  });

  it("does not write when nothing but the sign-in changed", () => {
    vi.useFakeTimers();
    const { rerender } = renderHook(({ s }) => usePersistStory(s),
      { initialProps: { s: start() } });
    rerender({ s: { ...start(), role: "gm" } });
    act(() => { vi.advanceTimersByTime(400); });
    // Written once (the copy is the same as an empty story), never twice.
    const n = sessionStorage.length;
    rerender({ s: { ...start(), role: "manager" } });
    act(() => { vi.advanceTimersByTime(400); });
    expect(sessionStorage.length).toBe(n);
  });
});

describe("what a reload cannot keep", () => {
  it("a photo ref of one page load never names a photo of another",
    async () => {
      const meta = { label: "x", time: "08:00", site: null,
        accuracyM: null, deviceTime: false };
      const before = memoryFileService();
      const after = memoryFileService();
      const old = await before.put("data:one", meta);
      const fresh = await after.put("data:two", meta);
      expect(fresh).not.toBe(old);
      expect(await after.get(old)).toBeNull();
    });
});
