import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DeskRouter } from "../../src/desk/DeskRouter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ItemPage } from "../../src/item/ItemPage";
import { ToastProvider } from "../../src/ui/Toast";

const source = buildDemoSource();

function As(p: { role: Role; meId?: string; hide?: boolean;
  children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: p.meId ?? null,
      seatGrants: [], readOnly: false } as never);
    if (p.hide === true) dispatch({ type: "toggle-amounts" });
    setReady(true);
  }, [dispatch, p.role, p.meId, p.hide]);
  return ready ? <>{p.children}</> : null;
}

export const show = (rest: string[], role: Role = "hr", meId?: string,
  hide = false) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <As role={role} {...(meId === undefined ? {} : { meId })}
          hide={hide}><DeskRouter rest={rest} /></As>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

describe("first weeks, rendered", () => {
  afterEach(cleanup);

  it("lists new starters for HR and opens a plan", async () => {
    show(["landing"]);
    expect(await screen.findByRole("heading", { name: "First weeks" }))
      .toBeTruthy();
    const list = await screen.findByRole("list", { name: "New starters" });
    expect(within(list).getAllByRole("link").length).toBe(3);
    expect(within(list).getByText("Kavya Iyer")).toBeTruthy();
  });

  it("marks a step done from the plan and says so", async () => {
    show(["landing", "emp-009"]);
    expect(await screen.findByRole("heading",
      { name: "First weeks: Kavya Iyer" })).toBeTruthy();
    expect(screen.getByText(/8 of 11 steps done, 2 late/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "Mark done" })[0]!);
    expect(await screen.findByText("Step marked done.")).toBeTruthy();
    expect(screen.getByText(/9 of 11 steps done, 1 late/)).toBeTruthy();
  });

  it("shows a new joiner their own plan in plain words", async () => {
    show(["landing"], "employee", "emp-009");
    expect(await screen.findByRole("link", { name: /Kavya Iyer/ }))
      .toBeTruthy();
    expect(screen.queryByText("Hanan Al Qassimi")).toBeNull();
  });

  it("answers IT with a page that is not available", async () => {
    show(["landing"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("opens as an item page", async () => {
    render(<LocaleProvider><DemoProvider source={source}><ToastProvider>
      <ItemPage rest={["desk", "landing.emp-009"]} /></ToastProvider>
    </DemoProvider></LocaleProvider>);
    expect((await screen.findAllByText("First weeks: Kavya Iyer")).length)
      .toBeGreaterThan(0);
  });
});
