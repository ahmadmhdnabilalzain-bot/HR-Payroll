import { cleanup, fireEvent, render, screen }
  from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo, type Action } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { SuspensionView } from "../../src/suspension/SuspensionView";
import type { SuspAction } from "../../src/suspension/state";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

/**
 * The pages, rendered: HR opens a case, the General manager signs it
 * off, the pay effect follows the client's policy, the person reads
 * their own status, the IT role is shut out and Hide amounts masks.
 * The longer walk is e2e/suspension.spec.ts.
 */
afterEach(cleanup);
const d = source.at({});
const P = d.people.personas();
const EMP = P.employeeId;

function Probe(p: { script?: SuspAction[] }) {
  const { state, dispatch } = useDemo();
  return (
    <>
      <p data-testid="probe">{state.suspCases.map((k) => k.status)
        .join(",")}</p>
      {(p.script ?? []).map((a, i) => (
        <button key={i} type="button" onClick={() => dispatch(
          a as unknown as Action)}>{`do-${i}`}</button>))}
    </>
  );
}

function page(role: "employee" | "manager" | "hr" | "it" | "gm",
  rest: string[], script: SuspAction[] = [], hide = false) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}>
            <SuspensionView rest={rest} />
            <Probe script={script} />
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const OPEN: SuspAction = { type: "susp-open", draft: { employeeId: EMP,
  category: "conduct", start: "2026-10-10", review: "2026-10-24",
  note: "HR note.", on: "2026-10-09", by: P.hrId } };
const SIGN: SuspAction = { type: "susp-signoff", id: "susp-1",
  on: "2026-10-09", by: P.gmId };

describe("the pages", () => {
  it("HR opens a suspension from the form", async () => {
    page("hr", ["new"]);
    const submit = await screen.findByRole("button",
      { name: "Open suspension" }) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Person"),
      { target: { value: EMP } });
    expect(submit.disabled).toBe(false);
    fireEvent.change(screen.getByLabelText("Review date"),
      { target: { value: "2000-01-01" } });
    expect(screen.getByText(/cannot be before the first day/)).toBeTruthy();
    expect(submit.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Review date"),
      { target: { value: "2099-01-01" } });
    fireEvent.click(submit);
    expect(screen.getByTestId("probe").textContent).toBe("open");
  });
  it("the General manager signs off from the case page", async () => {
    page("gm", ["susp-1"], [OPEN]);
    fireEvent.click(await screen.findByText("do-0"));
    fireEvent.click(await screen.findByRole("button",
      { name: "Sign off" }));
    expect(screen.getByTestId("probe").textContent).toBe("signed");
    expect(await screen.findByRole("button", { name: "Take back" }))
      .toBeTruthy();
  });
  it("shows the pay effect with an explain drawer, and masks it", async () => {
    const setPolicy: SuspAction = { type: "susp-policy", mode: "unpaid",
      divisor: 30, on: "2026-10-09", by: P.hrId };
    page("hr", ["susp-1"], [OPEN, SIGN, setPolicy]);
    for (const n of [0, 1, 2]) fireEvent.click(await screen.findByText(
      `do-${n}`));
    const fig = await screen.findByTestId("susp-effect-figure");
    expect(fig.textContent).toMatch(/AED/);
    expect(fig.textContent).not.toContain("•");
    expect(await screen.findByText(/not applied to the pay run/i))
      .toBeTruthy();
    fireEvent.click(fig.querySelector("button")!);
    expect(await screen.findByRole("dialog")).toBeTruthy();
  });
  it("Hide amounts masks the figure", async () => {
    page("hr", ["susp-1"], [OPEN, SIGN], true);
    for (const n of [0, 1]) fireEvent.click(await screen.findByText(
      `do-${n}`));
    const fig = await screen.findByTestId("susp-effect-figure");
    expect(fig.textContent).toContain("•");
  });
  it("the person reads their own status, read only, without the note",
    async () => {
      page("employee", ["person", EMP], [OPEN, SIGN]);
      fireEvent.click(await screen.findByText("do-0"));
      fireEvent.click(await screen.findByText("do-1"));
      expect(await screen.findByTestId("susp-now")).toBeTruthy();
      expect(screen.queryByText("HR note.")).toBeNull();
      expect(screen.queryByRole("button", { name: "Lift the suspension" }))
        .toBeNull();
    });
  it("the IT role is shut out, on every route", async () => {
    page("it", []);
    expect(await screen.findByText("This page is not open to your role."))
      .toBeTruthy();
    cleanup();
    page("it", ["susp-1"]);
    expect(await screen.findByText("This page is not open to your role."))
      .toBeTruthy();
    cleanup();
    page("it", ["settings"]);
    expect(await screen.findByText("This page is not open to your role."))
      .toBeTruthy();
  });
  it("the policy page starts at no change and saves a version",
    async () => {
      page("hr", ["settings"]);
      const sel = await screen.findByLabelText("Pay during a suspension") as
        HTMLSelectElement;
      expect(sel.value).toBe("none");
      fireEvent.change(sel, { target: { value: "half" } });
      fireEvent.click(screen.getByRole("button", { name: "Save policy" }));
      expect((await screen.findByTestId("susp-version")).textContent)
        .toBe("Version 1");
    });
});
