import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createElement, type FC, type ReactNode, useEffect } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { BenefitsView } from "../../src/benefits/BenefitsView";
import { BEN_WORDS } from "../../src/benefits/words";
import { resetFeatures } from "../../src/feature-switch/mirror";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { MONEY_MASK } from "../../src/ui/mask";
import type { ViewProps } from "../../src/views";
import { As, source } from "../helpers/show";

/** Refusal by URL: the benefits pages show a refusal, not the screen. */
afterEach(() => {
  cleanup();
  resetFeatures();
  location.hash = "";
});

/** Adds one valued line (AED 1,500.00) and, when `on`, turns the
 * benefits switch on. The line is always there, so a page that wrongly
 * opens has something to show. */
function Setup(p: { on: boolean }) {
  const { dispatch } = useDemo();
  useEffect(() => {
    dispatch({ type: "ben-item-add", by: "hr", on: "2026-12-01", item: {
      name: "Phone allowance", nameAr: "بدل الهاتف", type: "allowance",
      frequency: "monthly", costFils: 150000, minGrade: 1, maxGrade: 12,
      startsOn: "2026-01-01", endsOn: null } });
    if (p.on) {
      dispatch({ type: "feature-switch", feature: "benefits", on: true,
        by: "hr-1", role: "hr", at: "2026-12-01" });
    }
  }, [dispatch, p.on]);
  return null;
}

/** The benefits route for a seat, in the app's providers. */
function openRoute(role: Role, rest: string[], o: { on?: boolean;
  hide?: boolean } = {}) {
  location.hash = `#/benefits/${rest.join("/")}`;
  // Typed loosely: the providers take the same props as JSX does.
  const demo = DemoProvider as unknown as FC<{ source: unknown;
    children?: ReactNode }>;
  const as = As as unknown as FC<{ role: Role; hide?: boolean;
    children?: ReactNode }>;
  const view = BenefitsView as unknown as FC<ViewProps>;
  const tree = createElement(LocaleProvider, null,
    createElement(demo, { source },
      createElement(as, { role, hide: o.hide === true },
        createElement(Setup, { on: o.on === true }),
        createElement(view, { rest } as unknown as ViewProps))));
  return render(tree);
}

/** The catalogue's form and the report's table are the screens. */
const CATALOGUE_MARK = BEN_WORDS.addTitle.en;
const REPORT_MARK = BEN_WORDS.reportTitle.en;

describe("benefits refusal by URL: the catalogue", () => {
  it("control: HR with the switch on opens the catalogue", async () => {
    const { container } = openRoute("hr", ["catalogue"], { on: true });
    await waitFor(() => expect(container.querySelector("form")).not
      .toBeNull());
    expect(container.textContent).toContain(CATALOGUE_MARK);
  });

  it("(i) with the benefits switch off, HR gets the not-on page", () => {
    const { container } = openRoute("hr", ["catalogue"]);
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
    expect(container.querySelector("form")).toBeNull();
    expect(container.textContent).not.toContain(CATALOGUE_MARK);
  });

  it("(iii) a manager seat gets the refusal page, not the catalogue",
    async () => {
      const { container } = openRoute("manager", ["catalogue"], { on: true });
      await waitFor(() => expect(screen.getByRole("heading", { level: 1 }))
        .toBeTruthy());
      expect(container.querySelector("form")).toBeNull();
      expect(container.textContent).not.toContain(CATALOGUE_MARK);
    });
});

describe("benefits refusal by URL: the company report", () => {
  it("control: HR with the switch on opens the report", async () => {
    const { container } = openRoute("hr", ["report"], { on: true });
    await waitFor(() => expect(container.querySelector("table")).not
      .toBeNull());
    expect(container.textContent).toContain(REPORT_MARK);
  });

  it("(ii) with the benefits switch off, HR gets the not-on page", () => {
    const { container } = openRoute("hr", ["report"]);
    expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
    expect(container.querySelector("table")).toBeNull();
    expect(container.textContent).not.toContain(BEN_WORDS.colCost.en);
  });

  it("(iv) the IT seat gets the refusal page, with no table or figure",
    async () => {
      const { container } = openRoute("it", ["report"], { on: true });
      await waitFor(() => expect(screen.getByRole("heading", { level: 1 }))
        .toBeTruthy());
      expect(container.querySelector("table")).toBeNull();
      expect(container.textContent).not.toContain(BEN_WORDS.colCost.en);
      expect(container.textContent).not.toMatch(/1,?500/);
    });
});

describe("benefits: a benefit's amount is masked while amounts are hidden",
  () => {
    it("control: with amounts shown, HR sees the value in the box",
      async () => {
        const { container } = openRoute("hr", ["catalogue"], { on: true });
        await waitFor(() => expect(container.querySelector("ul"))
          .not.toBeNull());
        fireEvent.click(screen.getByRole("button",
          { name: BEN_WORDS.edit.en }));
        const box = screen.getByLabelText(BEN_WORDS.fValue.en) as
          HTMLInputElement;
        expect(box.value).toBe("1500");
      });

    it("(v) with Hide amounts on, neither the list nor the value box shows it",
      async () => {
        const { container } = openRoute("hr", ["catalogue"], { on: true,
          hide: true });
        await waitFor(() => expect(container.querySelector("ul"))
          .not.toBeNull());
        expect(container.textContent).not.toMatch(/1,?500/);
        fireEvent.click(screen.getByRole("button",
          { name: BEN_WORDS.edit.en }));
        const box = screen.getByLabelText(BEN_WORDS.fValue.en) as
          HTMLInputElement;
        expect(box.value).toBe(MONEY_MASK);
        expect(box.readOnly).toBe(true);
      });
  });
