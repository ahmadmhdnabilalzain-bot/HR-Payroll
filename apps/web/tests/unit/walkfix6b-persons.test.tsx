import type { ReactElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { Encash } from "../../src/time/more/Encash";
import { LeaveFor } from "../../src/time/more/LeaveFor";
import { WorkForm } from "../../src/compoff/Forms";
import { ChangeAsk } from "../../src/shifts/ChangeUi";
import { Travel } from "../../src/people/requests/Travel";
import { SplitRecord } from "../../src/people/requests/Splits";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

/*
 * Walk-fix 6b, group 3: forms where a PERSON used to default to the
 * first name in a list. Each one starts unchosen, and Send stays off
 * until the person is chosen (and the other picks are made).
 */
useFreshStory();
afterEach(cleanup);
const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

function mount(node: ReactElement, role: "hr" | "employee" = "hr") {
  return render(
    <LocaleProvider><DemoProvider source={source}><ToastProvider>
      <As role={role}>{node}</As>
    </ToastProvider></DemoProvider></LocaleProvider>);
}

const select = (label: string): HTMLSelectElement =>
  screen.getByLabelText(label) as HTMLSelectElement;

/** The first real option of a select (index 0 is the placeholder). */
function chooseFirst(label: string): void {
  const el = select(label);
  fireEvent.change(el, { target: { value: el.options[1]!.value } });
}

describe("HR records leave starts with the person and type unchosen", () => {
  it("opens with nothing chosen and Send off", () => {
    mount(<LeaveFor />);
    fireEvent.click(screen.getByRole("button", { name: "Record leave" }));
    expect(select("Person").value).toBe("");
    expect(select("Leave type").value).toBe("");
    expect(select("Reason").value).toBe("");
    expect(screen.getByRole("button", { name: "Send to their manager" })
      .getAttribute("aria-disabled")).toBe("true");
  });
});

describe("leave encashment starts with the person and days unchosen",
  () => {
    it("opens with no person and no days", () => {
      mount(<Encash rest={[]} />, "employee");
      fireEvent.click(screen.getByRole("button",
        { name: "Ask for encashment" }));
      expect(select("Person").value).toBe("");
      expect((screen.getByLabelText(/Days to turn into pay/) as
        HTMLInputElement).value).toBe("");
      expect(screen.getByRole("button", { name: "Send for sign-off" })
        .getAttribute("aria-disabled")).toBe("true");
    });
  });

describe("the HR work record starts with nothing chosen", () => {
  it("person, date and both times are empty; Send is off", () => {
    mount(<WorkForm />);
    expect(select("Person").value).toBe("");
    expect((screen.getByLabelText("Date worked") as HTMLInputElement)
      .value).toBe("");
    expect((screen.getByLabelText("First punch in") as HTMLInputElement)
      .value).toBe("");
    expect((screen.getByLabelText("Last punch out") as HTMLInputElement)
      .value).toBe("");
    expect(screen.getByRole("button", { name: "Add" })
      .getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(document.querySelector("p[role='alert']")?.textContent)
      .toBe("Choose the person");
  });

  it("Send is on once every field is chosen", () => {
    mount(<WorkForm />);
    chooseFirst("Person");
    fireEvent.change(screen.getByLabelText("Date worked"),
      { target: { value: "2026-10-04" } });
    fireEvent.change(screen.getByLabelText("First punch in"),
      { target: { value: "08:00" } });
    fireEvent.change(screen.getByLabelText("Last punch out"),
      { target: { value: "16:00" } });
    expect(screen.getByRole("button", { name: "Add" })
      .getAttribute("aria-disabled")).toBeNull();
  });
});

describe("the shift change starts with no person chosen", () => {
  it("the person select opens on its placeholder", () => {
    const d = buildDemoData();
    mount(<ChangeAsk people={d.shifts.people.slice(0, 3)} />);
    expect(select("For").value).toBe("");
    expect(select("For").options[0]!.textContent).toBe("Choose a person");
    expect(screen.getByRole("button", { name: "Ask for the change" }))
      .toBeTruthy();
  });
});

describe("the travel ticket starts with nobody chosen", () => {
  it("traveller and both dates are empty; Send is off", () => {
    mount(<Travel />);
    fireEvent.click(screen.getByRole("button",
      { name: "Request a ticket" }));
    expect(select("For").value).toBe("");
    expect(screen.getByRole("button", { name: "Send to the queue" })
      .getAttribute("aria-disabled")).toBe("true");
  });
});

describe("the approval split starts with no second checker chosen", () => {
  it("the second checker is the placeholder", () => {
    const d = buildDemoData();
    const a = d.approvalsInbox()[0]!;
    mount(<SplitRecord id={a.id} />);
    fireEvent.click(screen.getByRole("button",
      { name: "Add a second checker" }));
    expect(select("Second checker").value).toBe("");
    expect(screen.getByRole("button", { name: "Add the checker" })
      .getAttribute("aria-disabled")).toBe("true");
  });
});
