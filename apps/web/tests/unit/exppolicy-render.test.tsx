import { cleanup, configure, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { ExpView } from "../../src/exppolicy/ExpView";
import { claimsOf } from "../../src/exppolicy/model";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";

import { useFreshStory } from "../helpers/story";

configure({ asyncUtilTimeout: 8000 });
useFreshStory();
afterEach(cleanup);
const source = buildDemoSource();
const d0 = source.at({});
const TODAY = d0.people.asOf;
const c0 = claimsOf(d0, { role: "hr", catAsks: [], askMarks: [] } as never)[0]!;
const OFF: Action = { type: "exp-policy-save", by: "x", on: TODAY,
  enabled: false, rules: [] };
const ON: Action = { type: "exp-policy-save", by: "x", on: TODAY,
  enabled: true, rules: [{ category: c0.category, grade: null,
    perItemMax: 1000, monthlyMax: null, receiptAbove: null,
    overLimit: "flag" }] };

function Steps(p: { role: Role; actions: Action[];
  children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    dispatch({ type: "sign-in", role: "hr", meId: null });
    for (const a of p.actions) dispatch(a);
    dispatch({ type: "role", role: p.role });
    setReady(true);
  }, [dispatch, p]);
  return ready ? <>{p.children}</> : null;
}

const show = (rest: string[], role: Role, actions: Action[] = []) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <Steps role={role} actions={actions}>
          <Suspense fallback={null}><ExpView rest={rest} /></Suspense>
        </Steps>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

describe("the expense policy screens", () => {
  it("Setup opens while the policy is off", async () => {
    show(["setup"], "hr", [OFF]);
    await waitFor(() => expect(screen.getByRole("heading", { level: 1,
      name: "Expense policy" })).toBeTruthy());
  });
  it("Breaches and reports show the off page with a heading", async () => {
    for (const rest of [["breaches"], ["reports", "person"]]) {
      show(rest, "hr", [OFF]);
      await waitFor(() => expect(screen.getByRole("heading", { level: 1,
        name: "Expense policy is off" })).toBeTruthy());
      cleanup();
    }
  });
  it("lists a breach and signs it off with a reason", async () => {
    show(["breaches"], "hr", [ON]);
    await waitFor(() => expect(screen.getAllByText("Over the item limit")
      .length).toBeGreaterThan(0));
    fireEvent.click(screen.getAllByText("Sign off exception")[0]!);
    fireEvent.click(screen.getByText("Sign off with this reason"));
    expect(screen.getByText("Write a reason first.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Reason for the exception"),
      { target: { value: "Client visit" } });
    fireEvent.click(screen.getByText("Sign off with this reason"));
    await waitFor(() => expect(document.body.textContent).toContain(
      "Exception signed off by"));
  });
  it("IT is outside every page; the employee only has mine", async () => {
    show(["breaches"], "it", [ON]);
    await waitFor(() => expect(document.body.textContent).not.toContain(
      "Policy breaches"));
    cleanup();
    show(["reports", "person"], "employee", [ON]);
    await waitFor(() => expect(document.body.textContent).not.toContain(
      "Expenses by person"));
    cleanup();
    show(["mine"], "employee", [ON]);
    await waitFor(() => expect(screen.getByRole("heading", { level: 1,
      name: "My claim checks" })).toBeTruthy());
    expect(screen.queryByText("Sign off exception")).toBeNull();
  });
  it("the report opens with totals and a month filter", async () => {
    show(["reports", "category"], "hr", [ON]);
    await waitFor(() => expect(screen.getByRole("heading", { level: 1,
      name: "Expenses by person, category and cost centre" })).toBeTruthy());
    expect(screen.getByLabelText("Month")).toBeTruthy();
  });
  it("words a single limit and a single breach in the singular", async () => {
    show(["setup"], "hr", [ON]);
    await waitFor(() => expect(document.body.textContent).toContain(
      "1 limit"));
    expect(document.body.textContent).not.toContain("1 limits");
    expect(document.body.textContent).not.toContain("no limits set until");
    cleanup();
    show(["breaches"], "hr", [ON]);
    await waitFor(() => expect(screen.getAllByText("Over the item limit")
      .length).toBeGreaterThan(0));
    expect(document.body.textContent).not.toMatch(/\b1 breaches/);
  });
});
