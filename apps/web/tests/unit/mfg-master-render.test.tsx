import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { MfgView } from "../../src/manufacturing/MfgView";
import { MASTER_AR, MASTER_EN } from "../../src/manufacturing/wordsMaster";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/** The master pages of Manufacturing, rendered: one heading each,
 * something to read, no amount when amounts are hidden, no "approved". */
const PAGES: string[][] = [[], ["parts"], ["parts", "new"],
  ["parts", "part-s9"], ["parts", "part-s1", "edit"], ["parts", "ghost"],
  ["boms"], ["boms", "part-s9"], ["boms", "part-s9", "new"],
  ["routings"], ["routings", "part-s8"], ["routings", "wc", "new"],
  ["routings", "wc", "wc-s1"]];

async function show(rest: string[], role: Role, hide: boolean) {
  let r!: ReturnType<typeof render>;
  await act(async () => { r = render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}><MfgView rest={rest} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>); });
  return r;
}

vi.setConfig({ testTimeout: 120_000 });
afterEach(cleanup);

describe("Manufacturing master pages", () => {
  for (const rest of PAGES) {
    it(`/${rest.join("/")} reads with one heading, amounts hidden`,
      async () => {
        const { container } = await show(rest, "hr", true);
        await screen.findByRole("heading", { level: 1 },
          { timeout: 60_000 });
        expect(container.querySelectorAll("h1")).toHaveLength(1);
        const text = container.textContent ?? "";
        expect(text.length).toBeGreaterThan(40);
        expect(findMoney(text)).toEqual([]);
        expect(text.toLowerCase()).not.toContain("approved");
      });
  }

  it("the overview shows the OEE tile", async () => {
    const { container } = await show([], "gm", false);
    await screen.findByRole("heading", { level: 1 }, { timeout: 60_000 });
    expect(container.textContent).toContain("OEE by work centre");
  });

  it("the IT seat gets the wall and no figure", async () => {
    const { container } = await show(["parts"], "it", false);
    await screen.findByRole("heading", { level: 1 }, { timeout: 60_000 });
    expect(container.textContent).toContain("open to HR");
    expect(findMoney(container.textContent ?? "")).toEqual([]);
  });

  it("Arabic words match English keys and placeholders", () => {
    expect(Object.keys(MASTER_AR).sort())
      .toEqual(Object.keys(MASTER_EN).sort());
    const ph = (t: string): string[] =>
      (t.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(MASTER_EN) as (keyof typeof MASTER_EN)[]) {
      expect(ph(MASTER_AR[k]), k).toEqual(ph(MASTER_EN[k]));
      expect(MASTER_AR[k].length, k).toBeGreaterThan(0);
    }
  });
});
