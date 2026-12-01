import { cleanup, configure, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { AgentBar } from "../../src/wfhagent/AgentBar";
import { WfhAgentView } from "../../src/wfhagent/WfhAgentView";
import { useFreshStory } from "../helpers/story";

// jsdom has no modal dialog: open and close set the attribute only.
const dlg = HTMLDialogElement.prototype as unknown as Record<string,
  unknown>;
dlg["showModal"] ??= function (this: HTMLDialogElement) { this.open = true; };
dlg["close"] ??= function (this: HTMLDialogElement) { this.open = false; };

useFreshStory();
configure({ asyncUtilTimeout: 8000 });
afterEach(cleanup);
const SLOW = 30000;
const source = buildDemoSource();

function As(p: { role: Role; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    dispatch({ type: "sign-in", role: "hr", meId: null });
    dispatch({ type: "role", role: p.role });
    setReady(true);
  }, [dispatch, p.role]);
  return ready ? <>{p.children}</> : null;
}

const show = (role: Role, rest: string[]) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <As role={role}><AgentBar /><WfhAgentView rest={rest} /></As>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

const text = () => document.body.textContent ?? "";

describe("the work-from-home agent page", () => {
  it("says what is never captured; agree, start, indicator, pause",
    async () => {
      show("employee", ["me"]);
      await waitFor(() => expect(text())
        .toContain("Never captured, with no switch"));
      expect(text()).toContain("No screenshots");
      expect(text()).toContain("No samples yet.");
      expect(screen.queryByTestId("wfh-indicator")).toBeNull();
      fireEvent.click(screen.getByRole("button",
        { name: "Agree to the notice" }));
      fireEvent.click(screen.getByRole("button",
        { name: "Start demo agent" }));
      await waitFor(() => expect(screen.getByTestId("wfh-indicator"))
        .toBeTruthy());
      expect(text()).toContain("Demo agent on: counting active minutes");
      expect(text()).toContain("Data source");
      fireEvent.click(screen.getAllByRole("button", { name: "Pause" })[0]!);
      fireEvent.click(await screen.findByRole("button",
        { name: "Pause now" }));
      await waitFor(() => expect(text())
        .toContain("Demo agent paused: nothing is counted"));
    }, SLOW);

  it("IT sees nothing; HR sees who has agreed", async () => {
    show("it", ["me"]);
    await waitFor(() => expect(text()).not.toContain("Never captured"));
    cleanup();
    show("hr", ["people"]);
    await waitFor(() => expect(text()).toContain("Rashid Al Falasi"));
    expect(text()).toContain("How long samples are kept");
  }, SLOW);
});
