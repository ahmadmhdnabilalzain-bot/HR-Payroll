import { cleanup, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Cover } from "../../src/home/extra/Cover";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

/*
 * Walk-fix 6b, group 6: the manager's cover request keeps the suggested
 * cover visible as help, but nothing is chosen for them. Sending needs
 * the manager to pick the cover and tick to confirm.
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

describe("the manager's cover request is not one click", () => {
  it("the cover starts unchosen, the suggestion is help text, Send is off",
    async () => {
      render(
        <LocaleProvider><DemoProvider source={source}><ToastProvider>
          <As role="manager"><Cover /></As>
        </ToastProvider></DemoProvider></LocaleProvider>);
      const set = await screen.findByRole("button", { name: /Set cover/ },
        { timeout: 15000 });
      fireEvent.click(set);
      const cover = screen.getByLabelText(/Who decides while they are away/,
        { selector: "select" }) as HTMLSelectElement;
      expect(cover.value).toBe("");
      expect(cover.options[0]!.disabled).toBe(true);
      expect(document.body.textContent).toMatch(/Suggested/);
      const confirm = document.querySelector<HTMLInputElement>(
        "form input[type='checkbox']")!;
      expect(confirm.checked).toBe(false);
      const send = screen.getByRole("button", { name: "Send for sign-off" });
      expect(send.getAttribute("aria-disabled")).toBe("true");
      fireEvent.click(send);
      await waitFor(() => expect(document.body.textContent)
        .toMatch(/Choose who covers/));
    }, 30000);
});
