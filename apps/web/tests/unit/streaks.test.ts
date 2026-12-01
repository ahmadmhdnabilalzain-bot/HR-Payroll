import { cleanup, render, waitFor, act } from "@testing-library/react";
import { createElement, useEffect } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { boardOf, marksOf, type TeamStreak } from "../../src/streaks/model";
import type { MonthDay } from "../../src/clock/month";
import { contractProblems } from "../../src/components/explain";
import { currentExplain } from "../../src/streaks/explain";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, INITIAL, reduce, useDemo, type Action,
  type DemoState } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { streaks as en } from "../../src/i18n/en/streaks";
import { streakAudit } from "../../src/streaks/audit";
import { StreakBlock } from "../../src/streaks/StreakBlock";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";
import { createT } from "../../src/i18n/t";

useFreshStory();
afterEach(cleanup);

const d = buildDemoSource().at({});
const t = createT("en");
const hr = { ...INITIAL, role: "hr", readOnly: false } as DemoState;
const send = (s: DemoState, a: object): DemoState =>
  reduce(s, a as unknown as Action);
const day = (date: string, mark: MonthDay["mark"]): MonthDay => ({
  date, mark, times: "", clockIn: null, clockOut: null, worked: 0,
  scheduled: 0, lateMinutes: 0, overtimeMinutes: 0, detail: "" });
const week = (last: MonthDay["mark"]): MonthDay[] => [
  day("2026-11-30", "present"), day("2026-12-01", "present"),
  day("2026-12-02", "present"), day("2026-12-03", "present"),
  day("2026-12-04", last)];

describe("the switches start off and only HR or the GM may change them", () => {
  it("both switches are off in the starting story", () => {
    expect(INITIAL.streakOn).toBe(false);
    expect(INITIAL.boardOn).toBe(false);
  });

  it("HR turns the streaks switch on, then the team switch", () => {
    const on = send(hr, { type: "streak-view", on: true, by: "HR" });
    expect(on.streakOn).toBe(true);
    const board = send(on, { type: "streak-board", on: true, by: "HR" });
    expect(board.boardOn).toBe(true);
  });

  it("an employee, a manager or a read-only session changes nothing", () => {
    for (const s of [{ ...hr, role: "employee" as const },
      { ...hr, role: "manager" as const }, { ...hr, readOnly: true }]) {
      expect(send(s, { type: "streak-view", on: true, by: "x" })
        .streakOn).toBe(false);
    }
  });

  it("a change writes one audit line, and a no-op writes none", () => {
    const make = (action: string, area: string, _: unknown,
      summary: string) => ({ action, area, summary });
    const audit = streakAudit();
    const on: never = { type: "streak-view", on: true, by: "HR" } as never;
    const off: never = { type: "streak-view", on: false, by: "HR" } as never;
    const ctx = { s: hr, d, make: make as never, who: "HR" };
    expect(audit.handle(on, ctx)).toMatchObject({
      action: "setup.streak-switch", area: "setup" });
    expect(audit.handle(off, ctx)).toBeNull();
  });
});

describe("the streak block and the team list", () => {
  const me = d.people.people()[0]!.id;
  const Turn = (p: { on: boolean }) => {
    const { dispatch } = useDemo();
    useEffect(() => {
      dispatch({ type: "streak-view", on: p.on, by: "HR" } as never);
    }, [dispatch, p.on]);
    return null;
  };
  const block = createElement(StreakBlock, {
    days: [day("2026-12-01", "present")], today: "2026-12-01", me,
  });
  const tree = (on: boolean) => createElement(LocaleProvider, {
    children: createElement(DemoProvider, {
      source,
      children: createElement(ToastProvider, {
        children: createElement(As, {
          role: "hr",
          children: [createElement(Turn, { on, key: "turn" }), block],
        }),
      }),
    }),
  });

  it("the block is not rendered while the streaks switch is off", async () => {
    const { container } = render(tree(false));
    await act(async () => { await Promise.resolve(); });
    expect(container.querySelector("[data-testid=streak-block]")).toBeNull();
  });

  it("the block is rendered once the streaks switch is on", async () => {
    const { container } = render(tree(true));
    await waitFor(() => expect(container.querySelector(
      "[data-testid=streak-block]")).not.toBeNull());
  });

  it("the team list leaves out anyone whose streak has been broken", () => {
    const rows = (days: MonthDay[], id: string, name: string): TeamStreak => {
      const marks = marksOf(days, "2026-12-04");
      const cur = marks.length ? marks.filter((m) => m.onTime !== null)
        .reduceRight((n, m) => (n === -1 ? -1 : m.onTime ? n + 1 : -1), 0)
        : 0;
      return { id, name, marks, current: Math.max(cur, 0), best: 0,
        working: marks.length };
    };
    const board = boardOf([
      rows(week("present"), "ok", "Asha"),
      rows(week("absent"), "missed", "Bilal"),
    ]);
    expect(board.map((r) => r.id)).toEqual(["ok"]);
  });

  it("a person with no streak today is not named on the list", () => {
    const board = boardOf([{ id: "x", name: "Xavier", marks: [],
      current: 0, best: 0, working: 0 }]);
    expect(board).toEqual([]);
  });
});

describe("the explanation adds up and the words stay clear", () => {
  it("the streak working passes the explain panel's sum check", () => {
    const marks = week("present").map((m) => ({ date: m.date,
      onTime: m.mark === "present" }));
    const ex = currentExplain("emp", "Asha", marks, t);
    expect(contractProblems(ex)).toEqual([]);
    expect(ex.result.value).toEqual({ kind: "count", n: 5, text: "5" });
  });

  it("no streak text mentions pay or a late day", () => {
    const all = Object.values(en).join("\n");
    expect(all).not.toMatch(/\bpay|salary|payslip|wage|bonus|\bAED\b/i);
    expect(all).not.toMatch(/late|appro{2}ved/i);
  });
});
