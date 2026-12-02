import { Suspense } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { Revisions } from "../../src/pay/Revisions";
import { loadPay } from "../../src/pay/load";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

/*
 * Walk-fix 6b, group 4: the salary revision opens with no person, no
 * new basic and no effective date. The date used to start on 1 November
 * 2026, which is before the demo day.
 */
useFreshStory();
afterEach(cleanup);
beforeAll(async () => {
  await loadPay();
}, 60000);
const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

/* The page reads its data through `use`, so it suspends first. */
async function openRevision() {
  render(
    <LocaleProvider><DemoProvider source={source}><ToastProvider>
      <Suspense fallback={null}><As role="hr"><Revisions /></As>
      </Suspense>
    </ToastProvider></DemoProvider></LocaleProvider>);
  fireEvent.click(await screen.findByRole("button",
    { name: "Revise a salary" }));
}

describe("salary revision starts with nothing the person chose", () => {
  it("person, new basic and effective date start empty", async () => {
    await openRevision();
    const person = screen.getByLabelText("Person") as HTMLSelectElement;
    expect(person.value).toBe("");
    expect(person.options[0]!.textContent).toBe("Choose a person");
    expect((screen.getByLabelText(/New monthly basic/) as HTMLInputElement)
      .value).toBe("");
    expect((screen.getByLabelText(/Takes effect/) as HTMLInputElement)
      .value).toBe("");
  }, 30000);

  it("Send is off until all three are chosen", async () => {
    await openRevision();
    const send = screen.getByRole("button", { name: "Send for a decision" });
    expect(send.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(send);
    expect(screen.getAllByText("Choose the date it takes effect")
      .some((el) => el.tagName === "P")).toBe(true);
    const person = screen.getByLabelText("Person") as HTMLSelectElement;
    fireEvent.change(person, { target: { value: person.options[1]!.value } });
    fireEvent.change(screen.getByLabelText(/New monthly basic/),
      { target: { value: "9000" } });
    expect(send.getAttribute("aria-disabled")).toBe("true");
    fireEvent.change(screen.getByLabelText(/Takes effect/),
      { target: { value: "2026-12-01" } });
    expect(send.getAttribute("aria-disabled")).toBeNull();
  }, 30000);
});
