import { cleanup, fireEvent, render, screen, waitFor }
  from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { SecondStepPage } from "../../src/second-step/SecondStepPage";
import { useSecondStep } from "../../src/second-step/useSecondStep";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

afterEach(cleanup);

const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

function Probe() {
  const { state } = useDemo();
  return <p data-testid="probe">{`${state.secondStepConfig.enabled}|` +
    state.secondStepLog.map((x) => x.outcome).join(",")}</p>;
}

function Action() {
  const g = useSecondStep("pay-run-sign-off");
  return (
    <>
      <button type="button" onClick={() => g.gate(() => {
        document.title = "done";
      })}>go</button>
      {g.dialog}
    </>
  );
}

const wrap = (role: "hr" | "it", kids: React.ReactNode) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <As role={role}>{kids}<Probe /></As>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

describe("the second step page", () => {
  it("starts off; HR turns it on and the log stays empty", async () => {
    wrap("hr", <SecondStepPage rest={[]} />);
    const box = await screen.findByRole("checkbox",
      { name: "Off" }) as HTMLInputElement;
    expect(box.checked).toBe(false);
    fireEvent.click(box);
    await waitFor(() => expect(screen.getByTestId("probe").textContent)
      .toBe("true|"));
    expect(screen.getByText(/Second step turned on/)).toBeTruthy();
    expect(screen.getByText(/No code has been asked for yet/)).toBeTruthy();
  });
  it("IT reads it but cannot change it", async () => {
    wrap("it", <SecondStepPage rest={[]} />);
    const boxes = await screen.findAllByRole("checkbox");
    for (const x of boxes) expect((x as HTMLInputElement).disabled)
      .toBe(true);
    expect(screen.getByText(/HR and the General manager change it/))
      .toBeTruthy();
  });
});

describe("the gate", () => {
  it("runs at once while the setting is off", async () => {
    document.title = "";
    wrap("hr", <Action />);
    fireEvent.click(await screen.findByRole("button", { name: "go" }));
    expect(document.title).toBe("done");
    expect(screen.queryByText("Demo test code")).toBeNull();
  });
  it("asks for the code when on; wrong then right", async () => {
    document.title = "";
    wrap("hr", <><SecondStepPage rest={[]} /><Action /></>);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Off" }));
    fireEvent.click(screen.getByRole("button", { name: "go" }));
    expect(await screen.findByText("Demo test code")).toBeTruthy();
    const input = screen.getByLabelText("Code");
    fireEvent.change(input, { target: { value: "111111" } });
    fireEvent.click(screen.getByRole("button", { name: "Check the code" }));
    expect(await screen.findByText(/wrong. 2 tries left/)).toBeTruthy();
    expect(document.title).toBe("");
    fireEvent.change(input, { target: { value: "246810" } });
    fireEvent.click(screen.getByRole("button", { name: "Check the code" }));
    await waitFor(() => expect(document.title).toBe("done"));
    expect(screen.getByTestId("probe").textContent)
      .toBe("true|failed,passed");
  });
});
