import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Corrections } from "../../src/time/more/Corrections";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

/*
 * Walk-fix 6b, group 1: the attendance correction opens with nothing
 * chosen. Before this change it opened on the first person, "Present"
 * and 08:00 to 17:00, which could be sent as a pay-affecting record.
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

function openCorrection() {
  render(
    <LocaleProvider><DemoProvider source={source}><ToastProvider>
      <As role="hr"><Corrections /></As>
    </ToastProvider></DemoProvider></LocaleProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Correct a day" }));
}

/** The message beside a field (a paragraph), not a placeholder option. */
const message = (text: string): HTMLElement =>
  screen.getAllByText(text).find((el) => el.tagName === "P")!;

const sendButton = (): HTMLElement =>
  screen.getByRole("button", { name: "Send for sign-off" });

/** The first real option of a select (index 0 is the placeholder). */
function chooseFirst(label: string): void {
  const el = screen.getByLabelText(label) as HTMLSelectElement;
  fireEvent.change(el, { target: { value: el.options[1]!.value } });
}

describe("attendance correction starts with nothing the person chose", () => {
  it("opens with the person, state, clock times and reason empty", () => {
    openCorrection();
    expect((screen.getByLabelText("Person") as HTMLSelectElement).value)
      .toBe("");
    expect((screen.getByLabelText("It should read") as HTMLSelectElement)
      .value).toBe("");
    expect((screen.getByLabelText("In (hh:mm)") as HTMLInputElement).value)
      .toBe("");
    expect((screen.getByLabelText("Out (hh:mm)") as HTMLInputElement).value)
      .toBe("");
    expect((screen.getByLabelText("Reason") as HTMLTextAreaElement).value)
      .toBe("");
  });

  it("Send is disabled, and a tap names each missing field", () => {
    openCorrection();
    expect(sendButton().getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(sendButton());
    expect(message("Choose a person")).toBeTruthy();
    expect(message("Choose what it should read")).toBeTruthy();
    expect(message("Choose the clock-in time")).toBeTruthy();
    expect(message("Choose the clock-out time")).toBeTruthy();
    expect(message("Write the reason")).toBeTruthy();
    expect(screen.getByLabelText("In (hh:mm)").getAttribute("aria-invalid"))
      .toBe("true");
  });

  it("Send opens once every field is chosen", () => {
    openCorrection();
    chooseFirst("Person");
    chooseFirst("It should read");
    fireEvent.change(screen.getByLabelText("Day"),
      { target: { value: "2026-10-05" } });
    fireEvent.change(screen.getByLabelText("In (hh:mm)"),
      { target: { value: "08:10" } });
    fireEvent.change(screen.getByLabelText("Out (hh:mm)"),
      { target: { value: "17:00" } });
    fireEvent.change(screen.getByLabelText("Reason"),
      { target: { value: "Badge read late at the gate." } });
    expect(sendButton().getAttribute("aria-disabled")).toBeNull();
  });
});
