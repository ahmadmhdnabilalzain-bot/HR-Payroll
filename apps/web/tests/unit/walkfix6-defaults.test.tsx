import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { firstChoices, noChoices } from "../../src/asks/model";
import { AskForm } from "../../src/asks/AskForm";
import { buildDemoData } from "../../src/demo/data/adapter";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { RequestSheet } from "../../src/timeoff/RequestSheet";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

/*
 * Walk-fix 6: no request form starts on a choice the person did not
 * make. The leave sheet opens with both dates and the reason empty, and
 * Send says what is missing. The certificate and letter forms start on
 * a neutral placeholder and stay off until every drop-down is chosen.
 * Seeded history still uses firstChoices, so its values do not move.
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

const sendButton = (): HTMLElement =>
  screen.getByRole("button", { name: "Send request" });

function leaveSheet() {
  return render(
    <LocaleProvider><DemoProvider source={source}><ToastProvider>
      <As role="employee">
        <RequestSheet open onClose={() => undefined}
          onSent={() => undefined} />
      </As>
    </ToastProvider></DemoProvider></LocaleProvider>);
}

describe("the leave sheet starts with nothing the person did not pick",
  () => {
    it("opens with both dates and the reason empty, type unchanged",
      () => {
        leaveSheet();
        expect((screen.getByLabelText("First day") as HTMLInputElement)
          .value).toBe("");
        expect((screen.getByLabelText("Last day") as HTMLInputElement)
          .value).toBe("");
        expect((screen.getByLabelText("Reason") as HTMLSelectElement)
          .value).toBe("");
        expect((screen.getByLabelText("Type") as HTMLSelectElement)
          .value).toBe("lt-annual");
      });

    it("shows a neutral hint, not a balance or a day count", () => {
      leaveSheet();
      expect(screen.getByText("Choose the first and last day to see " +
        "the working days.")).toBeTruthy();
      const sum = document.querySelector("[aria-live='polite']")!;
      expect(sum.textContent).not.toMatch(/working days?\b/);
      expect(sum.textContent).not.toMatch(/left after this/);
    });

    it("Send is disabled, and a tap names each missing field", () => {
      leaveSheet();
      expect(sendButton().getAttribute("aria-disabled")).toBe("true");
      fireEvent.click(sendButton());
      expect(screen.getByText("Choose the first day.")).toBeTruthy();
      expect(screen.getByText("Choose the last day.")).toBeTruthy();
      expect(screen.getByText("Choose a reason before you send."))
        .toBeTruthy();
      expect(screen.getByLabelText("First day").getAttribute(
        "aria-invalid")).toBe("true");
    });

    it("Send opens up once both dates and a reason are chosen", () => {
      leaveSheet();
      fireEvent.change(screen.getByLabelText("First day"),
        { target: { value: "2026-11-16" } });
      fireEvent.change(screen.getByLabelText("Last day"),
        { target: { value: "2026-11-17" } });
      fireEvent.change(screen.getByLabelText("Reason"),
        { target: { value: "reason.travel" } });
      expect(sendButton().getAttribute("aria-disabled")).toBeNull();
      expect(screen.getByText("2 working days")).toBeTruthy();
    });
  });

describe("the request forms start on a neutral placeholder", () => {
  it("noChoices is empty; seeded history keeps its first options", () => {
    const d = buildDemoData();
    const tpl = d.signing.templates.find((x) => x.id ===
      "tpl-salary-certificate")!;
    expect(noChoices()).toEqual({});
    expect(firstChoices(d, tpl).purpose).toBe("Personal loan");
  });

  it("the certificate's purpose is not chosen, and the letter names none",
    () => {
      render(
        <LocaleProvider><DemoProvider source={source}><ToastProvider>
          <As role="employee">
            <AskForm templateId="tpl-salary-certificate" />
          </As>
        </ToastProvider></DemoProvider></LocaleProvider>);
      const purpose = screen.getByLabelText("What it is for") as
        HTMLSelectElement;
      expect(purpose.value).toBe("");
      expect(purpose.querySelector("option[value='']")?.textContent)
        .toBe("Choose what it is for");
      const preview = screen.getByTestId("letter-preview");
      expect(preview.textContent).not.toMatch(/personal loan/i);
      expect(preview.textContent).toMatch(/Choose what it is for/);
      expect(document.body.textContent).toMatch(
        /Choose each item above before you send\./);
    });
});
