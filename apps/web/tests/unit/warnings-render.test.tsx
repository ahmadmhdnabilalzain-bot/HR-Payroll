import { act, cleanup, fireEvent, render, screen }
  from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { WarningsView } from "../../src/warnings/WarningsView";
import { As, source } from "../helpers/show";

/**
 * The pages, rendered: HR turns a rule on in the settings and the
 * version is kept; the IT role and a line manager are shut out; the
 * person reads their own file (the seeded caution). The longer walk
 * is e2e/warnings.spec.ts.
 */
afterEach(cleanup);

function Probe() {
  const { state } = useDemo();
  const s = state.warnSettings;
  return <p data-testid="probe">{`${s.version}|${s.rules.filter((r) =>
    r.enabled).map((r) => r.id).join(",")}|${s.rules[0]?.threshold}`}</p>;
}

function page(role: "employee" | "manager" | "hr" | "it" | "gm",
  rest: string[]) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role}>
            <WarningsView rest={rest} />
            <Probe />
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

describe("the settings page", () => {
  it("starts with every rule off; HR turns one on and saves a version",
    async () => {
      page("hr", ["settings"]);
      const box = await screen.findByRole("checkbox",
        { name: "late arrival" }) as HTMLInputElement;
      expect(box.checked).toBe(false);
      expect(screen.getByTestId("probe").textContent).toBe("0||3");
      fireEvent.click(box);
      fireEvent.change(screen.getByLabelText("Events that ask for a " +
        "letter", { selector: "#warn-n-late" }), { target: { value: "5" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Save rules and wording" }));
      expect(screen.getByTestId("probe").textContent).toBe("1|late|5");
    });
  it("the General manager reads the rules and cannot save", async () => {
    page("gm", ["settings"]);
    const box = await screen.findByRole("checkbox",
      { name: "late arrival" }) as HTMLInputElement;
    expect(box.disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Save rules and wording" }))
      .toBeNull();
  });
  it("names the steps the law lists first and what is not built", async () => {
    page("hr", ["settings"]);
    expect(await screen.findByText(/Not built: deduction from pay/))
      .toBeTruthy();
    expect(screen.getByText(/starts off/i)).toBeTruthy();
  });
});

describe("who is shut out", () => {
  it("the IT role reads nothing, on any route", async () => {
    page("it", []);
    expect(await screen.findByText("This page is not open to your role."))
      .toBeTruthy();
    cleanup();
    page("it", ["person", "emp-017"]);
    expect(await screen.findByText("This page is not open to your role."))
      .toBeTruthy();
  });
  it("a line manager cannot open another person's file or a case",
    async () => {
      page("manager", ["person", "emp-008"]);
      expect(await screen.findByText("This page is not open to your role."))
        .toBeTruthy();
      cleanup();
      page("manager", ["warn-1"]);
      expect(await screen.findByText("This case is not here, or you may " +
        "not open it.")).toBeTruthy();
    });
  it("the person reads their own file: the seeded caution", async () => {
    page("employee", []);
    const list = await screen.findByTestId("warn-person-list");
    expect(list.textContent).toContain("WRN-2026-0002");
    expect(list.textContent).not.toContain("WRN-2026-0001");
    expect(screen.queryByTestId("warn-person-none")).toBeNull();
  });
  it("HR sees the rules-off line on a fresh list", async () => {
    await act(async () => { await loadTimeSource(); });
    page("hr", []);
    expect((await screen.findByTestId("warn-none")).textContent)
      .toContain("All rules are off");
  });
});
