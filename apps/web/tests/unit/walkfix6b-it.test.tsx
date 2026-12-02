import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ItAskForm } from "../../src/it/ItAskForm";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

/*
 * Walk-fix 6b, group 7: an IT request opens with the model, the reason,
 * the system or folder and the rights unchosen. The kit kind, the device
 * held, the urgency and the needed-by date keep their suggestions.
 */
useFreshStory();
afterEach(cleanup);

function openEquipment() {
  render(
    <LocaleProvider><DemoProvider source={source}><ToastProvider>
      <As role="employee">
        <ItAskForm templateId="tpl-it-equipment" />
      </As>
    </ToastProvider></DemoProvider></LocaleProvider>);
}

const select = (label: string): HTMLSelectElement =>
  screen.getByLabelText(label) as HTMLSelectElement;

describe("IT request starts with the model and reason unchosen", () => {
  it("model and reason show their placeholder; the kind stays suggested",
    () => {
      openEquipment();
      expect(select("Model").value).toBe("");
      expect(select("Model").options[0]!.disabled).toBe(true);
      expect(select("Why you need it").value).toBe("");
      expect(select("What you need").value).not.toBe("");
      expect(select("How urgent").value).toMatch(/^Normal/);
    });

  it("Send is disabled until the model and reason are chosen", () => {
    openEquipment();
    const send = screen.getByRole("button", { name: /^Send to / });
    expect(send.getAttribute("aria-disabled")).toBe("true");
    expect(send.hasAttribute("disabled")).toBe(false);
    fireEvent.change(select("Model"),
      { target: { value: select("Model").options[1]!.value } });
    fireEvent.change(select("Why you need it"),
      { target: { value: select("Why you need it").options[1]!.value } });
    expect(send.getAttribute("aria-disabled")).toBeNull();
  });
});
