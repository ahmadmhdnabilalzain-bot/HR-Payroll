import { act, cleanup, render, screen } from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoProvider, INITIAL, useDemo, type Role }
  from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { MfgView } from "../../src/manufacturing/MfgView";
import { manufacturingPostings } from "../../src/manufacturing/postings";
import { reduceMfg, type MfgAction } from "../../src/manufacturing/state";
import { AR, EN } from "../../src/manufacturing/words";
import { OPS_AR, OPS_EN } from "../../src/manufacturing/wordsOps";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
vi.setConfig({ testTimeout: 120_000 });
afterEach(() => { cleanup(); localStorage.clear(); });

const DAY = "2026-10-27";
const BY = "emp-028";

/** Dispatches steps before its children mount. */
function Steps(p: { steps: MfgAction[]; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    for (const a of p.steps) dispatch(a as never);
    setReady(true);
  }, [dispatch, p.steps]);
  return ready ? <>{p.children}</> : null;
}

async function show(rest: string[], role: Role, steps: MfgAction[] = [],
  lang: "en" | "ar" = "en", hide = false) {
  localStorage.setItem("prefs", JSON.stringify({ lang, theme: "light" }));
  let r!: ReturnType<typeof render>;
  await act(async () => { r = render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}><Steps steps={steps}>
            <MfgView rest={rest} /></Steps></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>); });
  return r;
}

const release = (id: string): MfgAction => ({ type: "mfg-mo-release", id,
  choose: {}, date: DAY, by: BY });
const run: MfgAction = { type: "mfg-mrp-run", date: DAY, horizon: 60,
  by: BY };

const PAGES: [string, string[], MfgAction[]][] = [
  ["orders list", ["orders"], []],
  ["new order", ["orders", "new"], []],
  ["draft order", ["orders", "mo-s3"], []],
  ["released order", ["orders", "mo-s3"], [release("mo-s3")]],
  ["done order", ["orders", "mo-s1"], []],
  ["missing order", ["orders", "ghost"], []],
  ["material plan, not run", ["mrp"], []],
  ["material plan, run", ["mrp"], [run]],
  ["capacity", ["capacity"], [release("mo-s3")]],
  ["costing", ["costing"], [release("mo-s3")]],
  ["costing of one order", ["costing", "mo-s1"], []],
];

describe("Manufacturing orders, plan, capacity and costing pages", () => {
  for (const lang of ["en", "ar"] as const) {
    for (const [name, rest, steps] of PAGES) {
      it(`${name} reads in ${lang}, one h1, no 'approved'`, async () => {
        const { container } = await show(rest, "hr", steps, lang);
        const h = await screen.findAllByRole("heading", { level: 1 },
          { timeout: 60_000 });
        expect(h).toHaveLength(1);
        const text = container.textContent ?? "";
        expect(text.length).toBeGreaterThan(40);
        expect(text.toLowerCase()).not.toContain("approved");
      });
    }
  }

  it("hides every amount when amounts are hidden", async () => {
    for (const rest of [["costing"], ["orders", "mo-s1"]]) {
      const { container } = await show(rest, "hr", [], "en", true);
      await screen.findByRole("heading", { level: 1 },
        { timeout: 60_000 });
      expect(findMoney(container.textContent ?? "")).toEqual([]);
      cleanup();
    }
  });

  for (const role of ["it", "manager", "employee"] as const) {
    it(`gives ${role} the wall and no figure`, async () => {
      const { container } = await show(["orders", "mo-s1"], role);
      await screen.findByRole("heading", { level: 1, name: "Manufacturing" });
      expect(container.textContent).not.toContain("MO-0001");
      expect(findMoney(container.textContent ?? "")).toEqual([]);
    });
  }
});

describe("Orders, plan, capacity and costing words", () => {
  const holes = (t: string): string[] => (t.match(/\{\w+\}/g) ?? []).sort();
  it("have Arabic for every English key, with the same placeholders", () => {
    const en = Object.keys(OPS_EN);
    expect(Object.keys(OPS_AR).sort()).toEqual([...en].sort());
    for (const k of en as (keyof typeof OPS_EN)[]) {
      expect(OPS_AR[k].length, k).toBeGreaterThan(0);
      expect(holes(OPS_AR[k]), k).toEqual(holes(OPS_EN[k]));
    }
  });
  it("keep their prefixes, stay unique and never say 'approved'", () => {
    for (const k of Object.keys(OPS_EN)) {
      expect(/^(ord|mrp|cap|cost)\./.test(k), k).toBe(true);
    }
    const all = [...Object.values(EN), ...Object.values(AR)].join(" ");
    expect(all.toLowerCase()).not.toContain("approved");
  });
});

describe("The happy path through the reducers", () => {
  const seat = (s: typeof INITIAL): typeof INITIAL =>
    ({ ...s, role: "hr" as const, readOnly: false });
  const go = (s: typeof INITIAL, ...as: MfgAction[]): typeof INITIAL =>
    as.reduce((x, a) => seat(reduceMfg(seat(x), a)), s);
  const wip = (s: typeof INITIAL): bigint => manufacturingPostings(s, "B")
    .flatMap((p) => p.lines).filter((l) => l.account === "1330")
    .reduce((n, l) => n + l.debit - l.credit, 0n);
  const at = { date: DAY, by: BY };

  it("makes the shelf unit: release, issue, finish, receive, close",
    () => {
      let s = go(seat(INITIAL), release("mo-s3"));
      let o = s.mfg.orders.find((x) => x.id === "mo-s3")!;
      expect(o.state).toBe("released");
      expect(o.reserved.length).toBe(3);
      for (const r of o.reserved) {
        s = go(s, { type: "mfg-issue", id: "mo-s3", partId: r.partId,
          qty: r.qty, ...at });
      }
      s = go(s, { type: "mfg-op-done", id: "mo-s3", seq: 10, minutes: 130,
        ...at }, { type: "mfg-op-done", id: "mo-s3", seq: 20,
        minutes: 70, ...at });
      s = go(s, { type: "mfg-receive", id: "mo-s3", qty: 6, ...at });
      expect(wip(s)).toBeGreaterThan(0n);
      s = go(s, { type: "mfg-mo-close", id: "mo-s3", ...at });
      o = s.mfg.orders.find((x) => x.id === "mo-s3")!;
      expect(o.state).toBe("done");
      expect(o.closed).not.toBeNull();
      expect(wip(s)).toBe(0n);
    });

  it("goes through the subcontract step of the leg set", () => {
    let s = go(seat(INITIAL), { type: "mfg-mo-add", partId: "part-s8",
      qty: 5, start: DAY, due: "2026-11-10", note: "", by: BY, on: DAY });
    const id = s.mfg.orders[s.mfg.orders.length - 1]!.id;
    s = go(s, release(id));
    const o = s.mfg.orders.find((x) => x.id === id)!;
    expect(o.state).toBe("released");
    for (const r of o.reserved) {
      s = go(s, { type: "mfg-issue", id, partId: r.partId, qty: r.qty,
        ...at });
    }
    s = go(s, { type: "mfg-op-done", id, seq: 10, minutes: 35, ...at });
    // The supplier step cannot be finished in-house, and waits its turn.
    const before = s;
    s = go(s, { type: "mfg-op-done", id, seq: 20, minutes: 5, ...at });
    expect(s.mfg.opLogs.length).toBe(before.mfg.opLogs.length);
    s = go(s, { type: "mfg-op-send", id, seq: 20, ...at });
    expect(s.mfg.orders.find((x) => x.id === id)!.ops[1]!.state)
      .toBe("sent");
    s = go(s, { type: "mfg-op-back", id, seq: 20, fee: 7500, ...at });
    s = go(s, { type: "mfg-op-done", id, seq: 30, minutes: 25, ...at });
    expect(s.mfg.opLogs.some((l) => l.kind === "sub" && l.fee === 7500))
      .toBe(true);
    s = go(s, { type: "mfg-receive", id, qty: 5, ...at },
      { type: "mfg-mo-close", id, ...at });
    expect(s.mfg.orders.find((x) => x.id === id)!.state).toBe("done");
    expect(wip(s)).toBe(0n);
  });

  it("takes a step back and removes its journal", () => {
    let s = go(seat(INITIAL), release("mo-s3"));
    s = go(s, { type: "mfg-issue", id: "mo-s3", partId: "part-s4",
      qty: 8, ...at });
    expect(wip(s)).toBeGreaterThan(0n);
    s = go(s, { type: "mfg-undo", kind: "issue",
      id: s.mfg.issues.find((i) => !i.seed)!.id, by: BY });
    expect(wip(s)).toBe(0n);
  });
});
