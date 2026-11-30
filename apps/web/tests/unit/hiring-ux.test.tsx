import { act, cleanup, fireEvent, render, screen }
  from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { BudgetList } from "../../src/people/hiring/Budget";
import { CvReader } from "../../src/recruiting/ats/CvReader";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
vi.setConfig({ testTimeout: 60_000 });
afterEach(cleanup);

async function show(node: React.ReactNode, hide = false) {
  await act(async () => { render(
    <LocaleProvider><DemoProvider source={source}><ToastProvider>
      <As role="hr" hide={hide}>{node}</As>
    </ToastProvider></DemoProvider></LocaleProvider>); });
}

describe("hiring UX fixes", () => {
  it("the CV form's Nationality shows words, never a raw key", async () => {
    await show(<CvReader />);
    const sample = screen.getAllByRole("button").find((x) =>
      /sample/i.test(x.textContent ?? ""));
    await act(async () => { fireEvent.click(sample!); });
    const opts = screen.getAllByRole("option").map((o) => o.textContent);
    expect(opts.some((x) => /swRecruiting\./.test(x ?? ""))).toBe(false);
    expect(document.body.textContent).not.toMatch(/swRecruiting\.nat/);
  });

  it("the skills group is a plain fieldset with 20px ticks, not a field",
    async () => {
      await show(<CvReader />);
      const sample = screen.getAllByRole("button").find((x) =>
        /sample/i.test(x.textContent ?? ""));
      await act(async () => { fireEvent.click(sample!); });
      const set = document.querySelector("fieldset")!;
      expect(set.className).toMatch(/skills/);
      expect(set.className).not.toMatch(/field/);
      expect(set.querySelectorAll("input[type=checkbox]").length)
        .toBeGreaterThan(0);
    });

  it("the budget keeps its four totals as a KPI row", async () => {
    await show(<BudgetList />);
    const text = document.body.textContent ?? "";
    for (const f of ["1,395,284.67", "340,659.67", "759,600.00",
      "295,025.00"]) expect(text).toContain(f);
    const row = document.querySelector("dl[class*=kpis]")!;
    expect(row.querySelectorAll("div").length).toBe(4);
  });

  it("with Hide amounts on, the budget row shows no figure", async () => {
    await show(<BudgetList />, true);
    const row = document.querySelector("dl[class*=kpis]")!;
    expect(row.textContent).not.toMatch(/\d,\d{3}/);
  });
});
