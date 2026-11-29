import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { createT } from "../../src/i18n/t";
import { chainFor } from "../../src/resign/model";
import { noticeFor } from "../../src/resign/notice";
import { ResignView } from "../../src/resign/ResignView";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * The form and the record, rendered: the prepared letter with the last
 * working day, Edit and Reset to template, the confirmation that states
 * the day, the kept text, and the decision buttons by person.
 */
const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

afterEach(cleanup);

function Probe() {
  const { state } = useDemo();
  const r = state.resignations[0];
  return <p data-testid="probe">{r === undefined ? "none"
    : `${r.id}|${r.edited}|${r.lastDay}|${r.letter}`}</p>;
}

function page(role: "employee" | "manager" | "hr" | "it", rest: string[],
  meId?: string) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} {...(meId === undefined ? {} : { meId })}>
            <ResignView rest={rest} />
            <Probe />
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const letter = () => screen.getByTestId("resign-letter").textContent ?? "";

describe("the resignation form", () => {
  it("shows the notice, the day and the prepared letter", async () => {
    page("employee", ["new"]);
    expect((await screen.findAllByText("26 November 2026")).length)
      .toBeGreaterThan(0);
    expect(screen.getByText("30 days")).toBeTruthy();
    expect(letter()).toContain("Dear Fatima Al Ketbi,");
    expect(letter()).toContain("my last working day will be 26 November " +
      "2026");
    expect(screen.getByText("Prepared wording. Press Edit to change it."))
      .toBeTruthy();
    // Reset has nothing to reset yet.
    expect((screen.getByRole("button", { name: "Reset to template" }) as
      HTMLButtonElement).disabled).toBe(true);
  });

  it("Edit makes the wording editable, Reset brings the template back",
    async () => {
      page("employee", ["new"]);
      const before = (await screen.findByTestId("resign-letter"))
        .textContent ?? "";
      fireEvent.click(screen.getByRole("button", { name: "Edit" }));
      const box = screen.getByLabelText("Letter text") as
        HTMLTextAreaElement;
      expect(box.tagName).toBe("TEXTAREA");
      fireEvent.change(box, { target: { value: "My own words." } });
      fireEvent.click(screen.getByRole("button", { name: "Done editing" }));
      expect(letter()).toBe("My own words.");
      expect(screen.getByText(/You changed the prepared wording/))
        .toBeTruthy();
      fireEvent.click(screen.getByRole("button",
        { name: "Reset to template" }));
      expect(letter()).toBe(before);
      expect(screen.getByText("Prepared wording. Press Edit to change it."))
        .toBeTruthy();
    });

  it("the reason goes into the prepared letter", async () => {
    page("employee", ["new"]);
    fireEvent.change(await screen.findByLabelText("Reason (optional)"),
      { target: { value: "Moving abroad" } });
    expect(letter()).toContain("My reason: Moving abroad");
  });

  it("sending asks first, states the day, and keeps the edited text",
    async () => {
      page("employee", ["new"]);
      await screen.findByTestId("resign-letter");
      fireEvent.click(screen.getByRole("button", { name: "Edit" }));
      fireEvent.change(screen.getByLabelText("Letter text"),
        { target: { value: "I resign with my own words." } });
      fireEvent.click(screen.getByRole("button",
        { name: "Send resignation" }));
      const dialog = await screen.findByRole("dialog", { hidden: true });
      expect(within(dialog).getByText(/Your last working day will be 26 /)
        .textContent).toContain("26 November 2026");
      expect(screen.getByTestId("probe").textContent).toBe("none");
      fireEvent.click(within(dialog).getByRole("button",
        { name: "Send resignation", hidden: true }));
      expect(screen.getByTestId("probe").textContent)
        .toBe("res-1|true|2026-11-26|I resign with my own words.");
    });

  it("the IT manager, a heads-grade person, gets the form with 90 days",
    async () => {
      page("it", ["new"]);
      expect((await screen.findAllByText("90 days")).length)
        .toBeGreaterThan(0);
    });

  it("a person without a record gets a plain line, not a blank page",
    async () => {
      // Another member of staff signed in as the employee.
      page("employee", ["new"], "emp-999");
      expect(await screen.findByText(/not on file yet|not here/))
        .toBeTruthy();
    });
});

/** Sends Jose's resignation at mount, and switches role on a button. */
function Walk(p: { children: React.ReactNode }) {
  const { state, dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const d = source.at({});
    const jose = d.people.personas().employeeId;
    const n = noticeFor(d, jose, d.people.asOf, createT("en"));
    if (!n.ok) throw new Error(n.text);
    dispatch({ type: "resign-new", draft: { employeeId: jose, by: jose,
      sentOn: d.people.asOf, lastDay: n.lastDay,
      noticeDays: n.noticeDays, payBy: n.payBy, reason: "",
      letter: "Sent letter text.", edited: true,
      chain: chainFor(d, jose) } });
    setReady(true);
  }, [dispatch]);
  return (
    <>
      {(["employee", "manager", "hr"] as const).map((r) => (
        <button key={r} type="button" data-testid={`as-${r}`}
          onClick={() => dispatch({ type: "role", role: r })}>{r}</button>
      ))}
      <p data-testid="role">{state.role}</p>
      {ready ? p.children : null}
    </>);
}

describe("the record and the decision", () => {
  const open = () => render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role="employee"><Walk>
            <ResignView rest={["res-1"]} /></Walk></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
  const btn = (name: string) => screen.queryByRole("button", { name });

  it("each person sees their own buttons, in order", async () => {
    open();
    expect((await screen.findAllByText("Resignation of Jose Reyes")).length)
      .toBeTruthy();
    expect(screen.getByTestId("resign-sent-letter").textContent?.trim())
      .toBe("Sent letter text.");
    // The person may withdraw; nobody else's buttons show.
    expect(btn("Withdraw")).toBeTruthy();
    expect(btn("Sign off")).toBeNull();
    expect(btn("Accept")).toBeNull();
    fireEvent.click(screen.getByTestId("as-manager"));
    expect(await screen.findByRole("button", { name: "Sign off" }))
      .toBeTruthy();
    expect(btn("Decline")).toBeTruthy();
    expect(btn("Withdraw")).toBeNull();
    expect(btn("Accept")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Sign off" }));
    // The manager has acted: nothing is left for them.
    expect(btn("Sign off")).toBeNull();
    fireEvent.click(screen.getByTestId("as-hr"));
    expect(await screen.findByRole("button", { name: "Accept" }))
      .toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(btn("Accept")).toBeNull();
    // Accepted: the letter can be downloaded as a PDF.
    expect(screen.getAllByText("Accepted").length).toBeGreaterThan(0);
    expect(btn("Download PDF")).toBeTruthy();
    fireEvent.click(screen.getByTestId("as-employee"));
    // A decision was made: the person can no longer withdraw.
    expect(btn("Withdraw")).toBeNull();
  });

  it("an unknown id says so plainly", async () => {
    cleanup();
    page("employee", ["res-9"]);
    expect(await screen.findByText(/not here, or you may not open it/))
      .toBeTruthy();
  });
});
