import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { AmountInput } from "../../src/ui/AmountInput";
import { MONEY_MASK } from "../../src/ui/mask";
import { ApprovalForm } from "../../src/ui/templates/ApprovalForm";
import { useFreshStory } from "../helpers/story";

/** Money fields: the figure never sits in an input while hidden. */
useFreshStory();
afterEach(cleanup);

const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

function Toggle() {
  const { dispatch } = useDemo();
  return <button type="button"
    onClick={() => dispatch({ type: "toggle-amounts" })}>flip</button>;
}

function Wrap(p: { children: React.ReactNode }) {
  return (
    <LocaleProvider>
      <DemoProvider source={buildDemoSource()}>
        <Toggle />{p.children}
      </DemoProvider>
    </LocaleProvider>);
}

describe("AmountInput", () => {
  it("masks and locks while hidden, restores after", () => {
    render(<Wrap><AmountInput label="Limit" value="1500.00"
      onChange={() => undefined} /></Wrap>);
    const box = screen.getByLabelText("Limit") as HTMLInputElement;
    expect(box.value).toBe("1500.00");
    expect(box.readOnly).toBe(false);
    fireEvent.click(screen.getByText("flip"));
    expect(box.value).toBe(MONEY_MASK);
    expect(box.readOnly).toBe(true);
    fireEvent.click(screen.getByText("flip"));
    expect(box.value).toBe("1500.00");
  });
});

describe("ApprovalForm money fields", () => {
  it("masks only the money field", () => {
    render(<Wrap><ApprovalForm open title="Ask" maker="a" checker="b"
      submitLabel="Send" onClose={() => undefined}
      onSubmit={() => null}
      fields={[
        { key: "pay", label: "Pay", kind: "number", money: true,
          initial: "25300" },
        { key: "days", label: "Days", kind: "number", initial: "4" },
      ]} /></Wrap>);
    const pay = screen.getByLabelText("Pay") as HTMLInputElement;
    const days = screen.getByLabelText("Days") as HTMLInputElement;
    expect(pay.value).toBe("25300");
    fireEvent.click(screen.getByText("flip"));
    expect(pay.value).toBe(MONEY_MASK);
    expect(pay.readOnly).toBe(true);
    expect(pay.type).toBe("text");
    expect(days.value).toBe("4");
    expect(days.readOnly).toBe(false);
  });
});
