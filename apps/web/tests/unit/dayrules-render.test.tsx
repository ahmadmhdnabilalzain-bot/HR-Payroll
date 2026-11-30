import { cleanup, configure, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { DaysFromHours } from "../../src/dayrules/Days";
import { DayrulesSettings } from "../../src/dayrules/Settings";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";

import { useFreshStory } from "../helpers/story";

configure({ asyncUtilTimeout: 8000 });
useFreshStory();
afterEach(cleanup);
beforeAll(async () => { await loadTimeSource(); }, 60000);
const source = buildDemoSource();

function Steps(p: { role: Role; hide?: boolean;
  children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    dispatch({ type: "sign-in", role: "hr", meId: null });
    dispatch({ type: "role", role: p.role });
    setReady(true);
  }, [dispatch, p]);
  return ready ? <>{p.children}</> : null;
}
const show = (ui: React.ReactNode, role: Role = "hr") => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <Steps role={role}><Suspense fallback={null}>{ui}</Suspense>
        </Steps>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

describe("the policy page", () => {
  it("opens with nothing switched on and saves a version", async () => {
    show(<DayrulesSettings />);
    expect(await screen.findByText("Day and overtime policy"))
      .toBeTruthy();
    expect(screen.getByTestId("dr-version").textContent)
      .toContain("Version not saved");
    fireEvent.change(screen.getByLabelText(/Tolerance \(minutes\)/),
      { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button",
      { name: "Save as a new version" }));
    await waitFor(() => expect(screen.getByTestId("dr-version")
      .textContent).toContain("Version 1"));
  });
  it("the IT manager gets the outside line, no fields", async () => {
    show(<DayrulesSettings />, "it");
    expect(await screen.findByText(/set by HR and the General manager/))
      .toBeTruthy();
    expect(screen.queryByLabelText(/Tolerance \(minutes\)/)).toBeNull();
  });
  it("Try a day shows a class for the typed times", async () => {
    show(<DayrulesSettings />);
    const r = await screen.findByTestId("try-result");
    expect(r.textContent).toContain("Full day");
  });
});

describe("Days from hours", () => {
  it("is live with no wall and shows a table and a summary", async () => {
    show(<DaysFromHours />);
    expect(await screen.findByRole("heading", { name: "Days from hours" }))
      .toBeTruthy();
    expect(screen.queryByText(/is off/)).toBeNull();
    await screen.findByTestId("try-day");
  });
  it("the IT manager sees no pay page", async () => {
    show(<DaysFromHours />, "it");
    expect(await screen.findByText(/for HR and the General manager/))
      .toBeTruthy();
    expect(screen.queryByTestId("days-summary")).toBeNull();
  });
});
