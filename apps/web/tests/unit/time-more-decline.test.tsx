import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useRef, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, INITIAL, useDemo, type Action }
  from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { Corrections } from "../../src/time/more/Corrections";
import { Encash } from "../../src/time/more/Encash";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

/**
 * The time-off pages that decline a request in the files store: leave
 * encashment (the record) and attendance corrections (the list). A
 * decline opens the shared sheet, is refused without a valid reason, and
 * once given shows the reason on the page.
 */

// jsdom has no modal dialog: stand in for it (as the hiring form test does).
HTMLDialogElement.prototype.showModal = function show() {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close = function close() {
  this.removeAttribute("open");
};
afterEach(cleanup);

const WHO = { by: "emp-028", role: "hr" as const, on: "2026-10-27" };
const REASON = "  Payroll cut-off has passed  ";
const SHOWN = "Reason: Payroll cut-off has passed";
/** The id the first request raised from the start state gets. */
const FIRST = `ask-new-${INITIAL.nextFile}`;

/** Makes the given requests once, before its children mount. */
function Seed(p: { steps: readonly Action[]; children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    for (const a of p.steps) dispatch(a);
    setReady(true);
  }, [dispatch, p.steps]);
  return ready ? <>{p.children}</> : null;
}

function page(role: "hr" | "gm", steps: readonly Action[],
  children: React.ReactNode) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role}>
            <Seed steps={steps}>{children}</Seed>
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const openSheet = () => document.querySelector("dialog[open]") as
  HTMLElement | null;

/** Opens the decline sheet from the page, types the reason, submits. */
function declineWith(reason: string): HTMLElement {
  fireEvent.click(screen.getByRole("button", { name: /^Decline$/ }));
  const dialog = openSheet();
  if (dialog === null) throw new Error("the decline sheet did not open");
  fireEvent.change(within(dialog).getByRole("textbox", { name: "Reason" }),
    { target: { value: reason } });
  return dialog;
}

describe("leave encashment: a decline needs a reason on the record", () => {
  const steps: Action[] = [{ type: "files", op: { op: "ask-new", draft: {
    ...WHO, kind: "encash", employeeId: "emp-016",
    values: { halves: "2" } } } } as Action];

  it("the sheet refuses a short reason, and shows the reason once given",
    () => {
      page("hr", steps, <Encash rest={[FIRST]} />);
      const dialog = declineWith("ab");
      const submit = within(dialog).getByRole("button", { name: /^Decline$/ });
      expect(submit.hasAttribute("disabled")).toBe(true);
      fireEvent.change(within(dialog).getByRole("textbox", {
        name: "Reason" }), { target: { value: REASON } });
      fireEvent.click(within(dialog).getByRole("button",
        { name: /^Decline$/ }));
      expect(openSheet()).toBeNull();
      expect(screen.getByText(SHOWN)).not.toBeNull();
    });
});

describe("attendance corrections: a decline needs a reason on the list", () => {
  // HR asks for a correction and signs it off, so the General manager
  // is the one who decides.
  const steps: Action[] = [
    { type: "files", op: { op: "ask-new", draft: { ...WHO,
      kind: "correction", employeeId: "emp-016", values: { day: "2026-10-05",
        to: "present", in: "08:00", out: "17:00", why: "Badge missed" } } } } as
      Action,
    { type: "files", op: { op: "ask-step", id: FIRST,
      step: { ...WHO, stage: "hr", verdict: "signed-off" } } } as Action,
  ];

  it("the General manager declines with a reason, and it shows", () => {
    page("gm", steps, <Corrections />);
    const dialog = declineWith(REASON);
    fireEvent.click(within(dialog).getByRole("button", { name: /^Decline$/ }));
    expect(openSheet()).toBeNull();
    expect(screen.getByText(SHOWN)).not.toBeNull();
  });
});
