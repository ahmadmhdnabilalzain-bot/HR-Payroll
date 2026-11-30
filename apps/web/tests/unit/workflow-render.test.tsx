import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { WorkflowView } from "../../src/workflow/WorkflowView";
import { As, source } from "../helpers/show";

/**
 * The builder's screens: the type list, the steps editor with buttons
 * (add, move, remove), the save, the custom switch (off until a route
 * is saved), the preview with a skipped step and its reason, and the
 * guard for roles that do not build routes.
 */
const show = (rest: string[], role: Role = "hr") => render(
  <LocaleProvider><DemoProvider source={source}><ToastProvider>
    <As role={role}><WorkflowView rest={rest} /></As>
  </ToastProvider></DemoProvider></LocaleProvider>);

const pick = (card: HTMLElement, label: string, value: string): void => {
  fireEvent.change(within(card).getByLabelText(label), {
    target: { value } });
};

describe("the workflow builder", () => {
  afterEach(cleanup);

  it("lists the wired types, each a link, with the fixed chain on",
    async () => {
      show([]);
      const link = await screen.findByRole("link",
        { name: "Open the route for Expense claim" });
      expect(link.getAttribute("href")).toBe("#/workflow/expense");
      expect(link.textContent).toContain("Fixed chain (no route built)");
    });

  it("builds, previews, saves and switches a route on", async () => {
    show(["expense"]);
    expect(await screen.findByText("Save the route before switching it on."))
      .toBeTruthy();
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByRole("button", { name: "Add a step" }));
    }
    const one = screen.getByRole("listitem", { name: "Step 1" });
    const two = screen.getByRole("listitem", { name: "Step 2" });
    pick(one, "Who signs off", "line-manager");
    pick(two, "Who signs off", "gm");
    pick(two, "Applies when", "ge");
    fireEvent.change(within(two).getByLabelText("Amount (AED)"),
      { target: { value: "5000" } });
    // The sample (AED 2,000.00) skips the General Manager, with why.
    expect(screen.getByText(/Skipped, step 2 \(General manager\): the amount/))
      .toBeTruthy();
    expect(screen.getByText("1. Line manager signs off first."))
      .toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Move step 2 up" }));
    expect(within(screen.getByRole("listitem", { name: "Step 1" }))
      .getByLabelText<HTMLSelectElement>("Who signs off").value).toBe("gm");
    fireEvent.click(screen.getByRole("button", { name: "Move step 1 down" }));
    fireEvent.click(screen.getByRole("button", { name: "Save the route" }));
    expect(await screen.findByText("Saved as version 1.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button",
      { name: "Switch the custom route on" }));
    expect(await screen.findByText(
      "On: new requests of this type follow the route below.")).toBeTruthy();
    expect(screen.getByText(/switched the custom route on/)).toBeTruthy();
  });

  it("says what is missing instead of saving a half-made route",
    async () => {
      show(["expense"]);
      fireEvent.click(await screen.findByRole("button",
        { name: "Add a step" }));
      fireEvent.click(screen.getByRole("button", { name: "Save the route" }));
      expect(screen.getByRole("alert").textContent)
        .toBe("Step 1: choose who signs off.");
      fireEvent.click(screen.getByRole("button", { name: "Remove step 1" }));
      expect(screen.getAllByText("No steps yet. Add the first step.")
        .length).toBeGreaterThan(0);
    });

  it("is closed to roles that do not build routes, and to unknown types",
    async () => {
      show([], "employee");
      expect(screen.queryByText("Workflow builder")).toBeNull();
      cleanup();
      show(["leave"]);
      expect(screen.queryByRole("button", { name: "Add a step" })).toBeNull();
    });
});
