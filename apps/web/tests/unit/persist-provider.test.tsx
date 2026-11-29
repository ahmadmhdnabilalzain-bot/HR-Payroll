import { fils } from "@payroll/engine";
import { act, render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { restartPersistence, storyKey } from "../../src/demo/persist";
import { DemoProvider, INITIAL, useDemo, type Demo }
  from "../../src/demo/state";

const source = buildDemoSource();

function mount(): { demo: () => Demo; unmount: () => void } {
  let seen: Demo | null = null;
  const Probe = () => {
    seen = useDemo();
    return null;
  };
  const r = render(<DemoProvider source={source}><Probe /></DemoProvider>);
  return { demo: () => seen!, unmount: r.unmount };
}

const loan = {
  type: "pay-request" as const, draft: { kind: "loan" as const,
    employeeId: "emp-017", amount: fils(1234500n), months: 6,
    month: "November 2026", effective: null, reason: "rent",
    requestedOn: "2026-10-27", makerId: "emp-028", checkerId: "emp-001" },
};

describe("the provider keeps the story across a reload", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    restartPersistence();
    history.replaceState(null, "", "/");
    vi.useFakeTimers();
  });

  it("an entry and its audit line are there after a remount", () => {
    const first = mount();
    act(() => { first.demo().dispatch(loan); });
    expect(first.demo().state.payRequests).toHaveLength(1);
    expect(first.demo().state.auditAdded.length).toBeGreaterThan(0);
    // A reload: the page hides, then the app starts again.
    act(() => { window.dispatchEvent(new Event("pagehide")); });
    first.unmount();
    const second = mount();
    const kept = second.demo().state;
    expect(kept.payRequests).toHaveLength(1);
    expect(kept.payRequests[0]!.amount).toBe(fils(1234500n));
    expect(kept.auditAdded.map((x) => x.action)).toContain(
      "pay.request-sent");
    expect(kept.nextPay).toBe(2);
    second.unmount();
  });

  it("a story of another shape starts clean", () => {
    sessionStorage.setItem(storyKey({ ...INITIAL }), "{\"ibans\":3}");
    const m = mount();
    expect(m.demo().state.payRequests).toEqual([]);
    expect(m.demo().state.ibans).toEqual({});
    m.unmount();
  });
});
