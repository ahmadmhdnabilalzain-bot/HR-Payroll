import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { SupportAccess }
  from "../../src/setup/security/SupportAccess";
import { ToastProvider } from "../../src/ui/Toast";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

// jsdom has no modal dialog: stand in for it (as the other tests do).
HTMLDialogElement.prototype.showModal = function show() {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close = function close() {
  this.removeAttribute("open");
};

useFreshStory();
afterEach(cleanup);

/** Signs a seat in, as the other setup render tests do. */
function Seat(p: { role: Role; children: ReactNode }) {
  const { dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: null, seatGrants: [],
      readOnly: false } as never);
    // The support feature is off by default: switch it on for the page.
    dispatch({ type: "feature-switch", feature: "support-access", on: true,
      by: "emp-001", role: "hr", at: "2026-12-01" });
    setLang("en");
    setReady(true);
  }, [dispatch, p.role, setLang]);
  return ready ? <>{p.children}</> : null;
}

function show(role: Role) {
  return render(
    <LocaleProvider><DemoProvider source={source}><ToastProvider>
      <Seat role={role}><SupportAccess /></Seat>
    </ToastProvider></DemoProvider></LocaleProvider>);
}

const NONE = "No support seat is granted. The vendor's support staff " +
  "see nothing.";

describe("Support access page", () => {
  it("starts with no seats, so the vendor sees nothing", async () => {
    show("hr");
    expect(await screen.findByText(NONE)).toBeTruthy();
  });

  it("lets HR grant a seat, and says why a reason is needed", async () => {
    show("hr");
    fireEvent.click(await screen.findByRole("button", {
      name: "Grant a seat" }));
    fireEvent.click(screen.getByRole("button", { name: "Grant seat" }));
    expect(screen.getByRole("alert").textContent)
      .toBe("Give a reason (up to 200 characters).");
    fireEvent.change(screen.getByLabelText("Reason"),
      { target: { value: "Fix a report export" } });
    fireEvent.click(screen.getByRole("button", { name: "Grant seat" }));
    expect(await screen.findByText("Active")).toBeTruthy();
    expect(screen.getByText("Fix a report export")).toBeTruthy();
  });

  it("logs a refused pay visit, even on a seat that is active", async () => {
    show("hr");
    fireEvent.click(await screen.findByRole("button", {
      name: "Grant a seat" }));
    fireEvent.change(screen.getByLabelText("Reason"),
      { target: { value: "Reports check" } });
    fireEvent.click(screen.getByRole("button", { name: "Grant seat" }));
    await screen.findByText("Active");
    fireEvent.click(screen.getByRole("tab", { name: "Access log" }));
    fireEvent.click(screen.getByRole("button", {
      name: "Open a pay page" }));
    expect(screen.getByText("Refused: pay is never open to support"))
      .toBeTruthy();
  });

  it("does not let an employee grant or revoke a seat", async () => {
    show("employee");
    const grant = await screen.findByRole("button", { name: "Grant a seat" });
    expect((grant as HTMLButtonElement).disabled).toBe(true);
  });
});
