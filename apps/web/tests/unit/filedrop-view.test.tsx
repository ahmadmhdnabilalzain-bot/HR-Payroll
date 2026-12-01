import { act, cleanup, fireEvent, render, screen } from
  "@testing-library/react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { FileDropView } from "../../src/filedrop/FileDropView";
import { resetFin } from "../../src/finswitch/mirror";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/** Turns the Reports by SFTP switch on, as HR would, before the page. */
function SwitchOn(p: { children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "fin-switch", feature: "filedrop", on: true,
      by: "emp-001", role: "hr", at: "2026-10-27" } as never);
    setReady(true);
  }, [dispatch]);
  return ready ? <>{p.children}</> : null;
}

async function show(rest: string[], role: Role) {
  let r!: ReturnType<typeof render>;
  await act(async () => { r = render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <SwitchOn>
            <As role={role}>
              <FileDropView rest={rest} />
            </As>
          </SwitchOn>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>); });
  return r;
}

afterEach(() => {
  cleanup();
  resetFin();
});

describe("Reports by SFTP pages: who may open them", () => {
  it("opens the destinations page for HR", async () => {
    await show(["destinations"], "hr");
    expect(await screen.findByRole("heading", { name: "Destinations" }))
      .toBeTruthy();
  });

  it("refuses an employee, a manager and IT by URL", async () => {
    for (const role of ["employee", "manager", "it"] as const) {
      const r = await show(["destinations"], role);
      expect(screen.queryByRole("heading", { name: "Destinations" }),
        role).toBeNull();
      expect(screen.queryByRole("button", { name: "Add destination" }),
        role).toBeNull();
      r.unmount();
    }
  });

  it("refuses the schedules and the log by URL for IT", async () => {
    const r1 = await show(["schedules"], "it");
    expect(screen.queryByRole("button", { name: "Send now" })).toBeNull();
    r1.unmount();
    await show(["log"], "it");
    expect(screen.queryByRole("heading", { name: "Delivery log" })).toBeNull();
  });
});

describe("Reports by SFTP: the key", () => {
  it("is never shown again after save, only Key stored", async () => {
    const KEY = "TYPED-ONCE-KEY-5528";
    const { container } = await show(["destinations"], "hr");
    const field = (label: string) =>
      screen.getByText(label).parentElement?.querySelector("input") as
        HTMLInputElement;
    fireEvent.change(field("Name"), { target: { value: "Demo bank drop" } });
    fireEvent.change(field("Host (must end in .demo.invalid)"),
      { target: { value: "files.demo.invalid" } });
    fireEvent.change(field("Folder path"), { target: { value: "/inbound" } });
    const pw = field("Key (typed once, never shown again)");
    expect(pw.type).toBe("password");
    fireEvent.change(pw, { target: { value: KEY } });
    fireEvent.click(screen.getByRole("button", { name: "Add destination" }));
    await screen.findByText("Key stored");
    expect(container.innerHTML).not.toContain(KEY);
    expect(container.textContent ?? "").not.toContain(KEY);
    expect(field("Key (typed once, never shown again)").value).toBe("");
  });
});
