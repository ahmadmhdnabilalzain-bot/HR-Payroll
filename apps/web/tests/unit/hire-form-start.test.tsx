import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL } from "../../src/demo/state";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { hireCost } from "../../src/people/hiring/model";
import { RequestForm } from "../../src/people/hiring/RequestForm";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

// jsdom has no modal dialog: stand in for it.
HTMLDialogElement.prototype.showModal = function show() {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close = function close() {
  this.removeAttribute("open");
};
afterEach(() => {
  cleanup();
  history.replaceState(null, "", location.pathname);
});

const d = buildDemoSource().at({});

/** Writes the count of new requests into the page, for the tests. */
function Count(p: { children: React.ReactNode }) {
  const { state } = useDemo();
  return <>
    <p data-testid="raised">{state.hiringNew.length}</p>
    <p data-testid="drafts">{JSON.stringify(state.hiringDrafts)}</p>
    {p.children}
  </>;
}

function page(role: Role = "manager") {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role}>
            <Count>
              <RequestForm budgetId={null} />
            </Count>
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const sendButton = () => screen.getByRole("button",
  { name: "Send for sign-off" });
const choose = (picker: RegExp, option: string) => {
  fireEvent.click(screen.getByRole("button", { name: picker }));
  fireEvent.click(screen.getByRole("option", { name: option }));
};
const openDialogs = () => document.querySelectorAll("dialog[open]");
const raised = () => screen.getByTestId("raised").textContent;

describe("Request a hire: the form opens with nothing chosen", () => {
  it("Role, Grade and Reason show a neutral placeholder", () => {
    page();
    expect(screen.getByRole("button", { name: "Role: Choose a role" }))
      .not.toBeNull();
    expect(screen.getByRole("button", { name: "Grade: Choose a grade" }))
      .not.toBeNull();
    expect(screen.getByRole("button", { name: "Reason: Choose a reason" }))
      .not.toBeNull();
  });

  it("Position and number of people keep their defaults", () => {
    page();
    expect(screen.getByRole("button", { name: /^Position: A new position/ }))
      .not.toBeNull();
    expect(screen.getByRole("button", { name: /^How many people: 1 person$/ }))
      .not.toBeNull();
  });

  it("the cost summary says what is needed and shows no figure", () => {
    page();
    expect(screen.getByText("Choose a role and a grade to see the cost"))
      .not.toBeNull();
    expect(screen.queryByText(/First-year cost/)).toBeNull();
    const summary = document.querySelector("aside")?.textContent ?? "";
    expect(summary).not.toMatch(/\d{1,3},\d{3}/);
  });

  it("Send for sign-off is disabled until every required field is chosen",
    () => {
      page();
      expect(sendButton().getAttribute("aria-disabled")).toBe("true");
      choose(/^Role:/, "Archive clerk");
      expect(sendButton().getAttribute("aria-disabled")).toBe("true");
      choose(/^Grade:/, "Grade 1");
      expect(sendButton().getAttribute("aria-disabled")).toBe("true");
      choose(/^Reason:/, "A new role");
      expect(sendButton().getAttribute("aria-disabled")).toBe("false");
    });

  it("Save draft is available with nothing chosen and saves it so", () => {
    page();
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    const saved = screen.getByTestId("drafts").textContent ?? "";
    expect(saved).toContain('"jobKey":""');
    expect(saved).toContain('"grade":0');
    expect(saved).toContain('"reason":""');
    expect(raised()).toBe("0");
  });
});

describe("Request a hire: missing fields are said on send", () => {
  it("each missing field says so beside it; nothing is sent or opened",
    () => {
      page();
      fireEvent.click(sendButton());
      expect(screen.getByText("Choose a role before sending.")).not.toBeNull();
      expect(screen.getByText("Choose a grade before sending.")).not.toBeNull();
      expect(screen.getByText("Choose a reason before sending."))
        .not.toBeNull();
      expect(openDialogs()).toHaveLength(0);
      expect(raised()).toBe("0");
    });

  it("a message goes once its field is chosen; the others stay", () => {
    page();
    fireEvent.click(sendButton());
    choose(/^Role:/, "Archive clerk");
    expect(screen.queryByText("Choose a role before sending.")).toBeNull();
    expect(screen.getByText("Choose a grade before sending.")).not.toBeNull();
    expect(screen.getByText("Choose a reason before sending.")).not.toBeNull();
  });

  it("the grade the role allows is offered; the placeholder is first", () => {
    page();
    choose(/^Role:/, "Archive clerk");
    fireEvent.click(screen.getByRole("button", { name: /^Grade:/ }));
    const options = screen.getAllByRole("option");
    expect(options[0]?.textContent).toContain("Choose a grade");
    expect(options.map((o) => o.textContent)).toContain("Grade 1");
  });
});

describe("Request a hire: the confirmation before anything is sent", () => {
  it("repeats the request; Back leaves it unsent; Send request sends it",
    () => {
      const { container } = page();
      choose(/^Role:/, "Archive clerk");
      choose(/^Grade:/, "Grade 1");
      choose(/^Reason:/, "A new role");
      fireEvent.click(sendButton());

      const dialog = openDialogs()[0] as HTMLElement;
      expect(dialog).not.toBeUndefined();
      const sheet = within(dialog);
      expect(sheet.getByRole("heading", { name: "Send this request?" }))
        .not.toBeNull();
      expect(dialog.textContent).toContain("Archive clerk");
      expect(dialog.textContent).toContain("Grade 1");
      expect(dialog.textContent).toContain("1 person");
      expect(dialog.textContent).toContain("A new role");
      expect(dialog.textContent).toContain("82,132.27");
      expect(raised()).toBe("0");

      fireEvent.click(sheet.getByRole("button", { name: "Back" }));
      expect(openDialogs()).toHaveLength(0);
      expect(raised()).toBe("0");
      expect(container.textContent).toContain("Archive clerk");

      fireEvent.click(sendButton());
      fireEvent.click(within(openDialogs()[0] as HTMLElement).getByRole(
        "button", { name: "Send request" }));
      expect(raised()).toBe("1");
    });
});

describe("Request a hire: the cost is the same as before", () => {
  it("Archive clerk at grade 1 costs AED 82,132.27 for the first year",
    () => {
      const start = d.hiring.addDays(d.hiring.asOf, 69);
      const cost = hireCost(d, INITIAL, { grade: 1, startIso: start,
        headcount: 1, budgetId: null });
      expect(cost.firstYear).toBe(8213227n);
      const { container } = page();
      choose(/^Role:/, "Archive clerk");
      choose(/^Grade:/, "Grade 1");
      expect(screen.getAllByText(/First-year cost/).length).toBeGreaterThan(0);
      expect(container.textContent).toContain("82,132.27");
    });
});
