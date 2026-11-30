import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { DocGapsView } from "../../src/docgaps/DocGapsView";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

afterEach(cleanup);

function Probe() {
  const { state } = useDemo();
  return <p data-testid="probe">{`${state.dgRules.length}|` +
    `${state.dgReminders.length}|${state.dgWaivers.filter((w) =>
      w.takenBackOn === null).length}`}</p>;
}

function Seed() {
  const { data, dispatch } = useDemo();
  useEffect(() => {
    dispatch({ type: "dg-starter", on: data.people.asOf, by: "x" } as
      never);
  }, [data, dispatch]);
  return null;
}

function page(role: "employee" | "manager" | "hr" | "it" | "gm",
  rest: string[], seed = false) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role}>
            {seed && <Seed />}
            <DocGapsView rest={rest} />
            <Probe />
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

describe("HR", () => {
  it("flags nothing until rules exist; the starter then lists gaps",
    async () => {
      page("hr", []);
      expect(await screen.findByTestId("dg-norules")).toBeTruthy();
      expect(screen.getByTestId("dg-none")).toBeTruthy();
      cleanup();
      page("hr", ["rules"]);
      fireEvent.click(await screen.findByRole("button",
        { name: "Start from a suggested list" }));
      expect(screen.getByTestId("probe").textContent?.startsWith("5|"))
        .toBe(true);
      expect(screen.getByText(/starting list the client edits/))
        .toBeTruthy();
    });
  it("reminds, rate limits, waives with a reason and takes back",
    async () => {
      page("hr", [], true);
      const list = await screen.findByTestId("dg-list");
      const first = within(list).getAllByRole("listitem")[0] as HTMLElement;
      const remind = within(first).getByRole("button",
        { name: /^Remind:/ }) as HTMLButtonElement;
      fireEvent.click(remind);
      expect(screen.getByTestId("probe").textContent).toMatch(/\|1\|0$/);
      expect(screen.getByTestId("dg-log")).toBeTruthy();
      expect((within(first).getByRole("button", { name: /^Remind:/ }) as
        HTMLButtonElement).disabled).toBe(true);
      fireEvent.click(within(first).getByRole("button",
        { name: /^Waive:/ }));
      const save = screen.getByRole("button",
        { name: "Sign off the waiver" }) as HTMLButtonElement;
      expect(save.disabled).toBe(true);
      fireEvent.change(screen.getByLabelText(/Reason for waiving/),
        { target: { value: "Held by the bank" } });
      fireEvent.click(save);
      expect(screen.getByTestId("probe").textContent).toMatch(/\|1\|1$/);
      fireEvent.click(await within(screen.getByTestId("dg-waived"))
        .findByRole("button", { name: /^Take back:/ }));
      expect(screen.getByTestId("probe").textContent).toMatch(/\|1\|0$/);
    });
  it("filters by department and grade", async () => {
    page("hr", [], true);
    const all = (await screen.findByTestId("dg-listed")).textContent;
    const sel = screen.getByLabelText("Grade") as HTMLSelectElement;
    const grades = [...sel.options].map((o) => o.value).filter(Boolean);
    expect(grades.length).toBeGreaterThan(1);
    fireEvent.change(sel, { target: { value: grades[0] } });
    expect(screen.getByTestId("dg-listed").textContent).not.toBe(all);
  });
});

describe("other seats", () => {
  it("IT cannot open the page", async () => {
    page("it", []);
    expect(await screen.findByText("This page is not open to your role."))
      .toBeTruthy();
    cleanup();
    page("it", ["mine"]);
    expect(await screen.findByText("This page is not open to your role."))
      .toBeTruthy();
  });
  it("the General manager cannot open the rules editor's controls",
    async () => {
      page("gm", ["rules"]);
      expect(await screen.findByText(/You can read the rules/))
        .toBeTruthy();
      expect(screen.queryByRole("button", { name: "Save rule" }))
        .toBeNull();
    });
  it("an employee reads their own list; a manager reads team counts",
    async () => {
      page("employee", []);
      expect(await screen.findByTestId("dg-mine-count")).toBeTruthy();
      expect(screen.getByTestId("dg-mine-none")).toBeTruthy();
      cleanup();
      page("manager", []);
      const t = await screen.findByTestId("dg-team-none");
      expect(within(t.parentElement as HTMLElement)
        .queryByRole("link")).toBeNull();
    });
});
