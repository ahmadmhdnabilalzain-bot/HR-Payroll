import { cleanup, render, act } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { useCreateRun } from "../../src/payrun/runkey/useCreateRun";

afterEach(cleanup);
const source = buildDemoSource();
let hook: ReturnType<typeof useCreateRun>;
let runs = 0;
let audit = 0;
function Probe() {
  hook = useCreateRun();
  const { state } = useDemo();
  runs = state.runKey.runs.length;
  audit = state.auditAdded.filter((e) =>
    e.action.startsWith("pay-run.")).length;
  return null;
}

describe("useCreateRun", () => {
  it("two synchronous calls make one run; a retry is absorbed and audited",
    async () => {
      try { sessionStorage.clear(); } catch { /* blocked */ }
      render(<DemoProvider source={source}><Probe /></DemoProvider>);
      let first = false;
      let second = true;
      act(() => { first = hook.start("2026-11");
        second = hook.start("2026-11"); });
      expect(first).toBe(true);
      expect(second).toBe(false);
      await act(async () => { await Promise.resolve(); });
      expect(runs).toBe(1);
      expect(audit).toBe(1);
      act(() => { hook.start("2026-11"); });
      await act(async () => { await Promise.resolve(); });
      expect(runs).toBe(1);
      expect(audit).toBe(2);
    });
});
