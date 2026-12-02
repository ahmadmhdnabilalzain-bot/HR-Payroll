import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MyAccess } from "../../src/me/MyAccess";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

/*
 * Walk-fix 6b, group 2: the access or role change request opens with
 * no role chosen. It used to start on "Line manager".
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

function openAccess() {
  render(
    <LocaleProvider><DemoProvider source={source}><ToastProvider>
      <As role="employee"><MyAccess /></As>
    </ToastProvider></DemoProvider></LocaleProvider>);
  fireEvent.click(screen.getByRole("button",
    { name: "Request access or a role change" }));
}

const sendButton = (): HTMLElement =>
  screen.getByRole("button", { name: "Send request" });

const message = (text: string): HTMLElement =>
  screen.getAllByText(text).find((el) => el.tagName === "P")!;

describe("access request starts with no role chosen", () => {
  it("opens with the role and the reason empty", () => {
    openAccess();
    const role = screen.getByLabelText("Role") as HTMLSelectElement;
    expect(role.value).toBe("");
    expect(role.options[0]!.textContent).toBe("Choose a role");
    expect((screen.getByLabelText("Why you need it") as
      HTMLTextAreaElement).value).toBe("");
  });

  it("Send is disabled, and a tap names each missing field", () => {
    openAccess();
    expect(sendButton().getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(sendButton());
    expect(message("Choose a role")).toBeTruthy();
    expect(message("Write why you need it")).toBeTruthy();
    expect(screen.getByLabelText("Role").getAttribute("aria-invalid"))
      .toBe("true");
  });

  it("Send opens once a role and a reason are chosen", () => {
    openAccess();
    const role = screen.getByLabelText("Role") as HTMLSelectElement;
    fireEvent.change(role, { target: { value: role.options[1]!.value } });
    fireEvent.change(screen.getByLabelText("Why you need it"),
      { target: { value: "Cover for the payroll." } });
    expect(sendButton().getAttribute("aria-disabled")).toBeNull();
  });
});
