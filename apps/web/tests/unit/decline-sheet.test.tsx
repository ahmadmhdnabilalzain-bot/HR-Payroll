// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { DeclineSheet } from "../../src/ui/decline/DeclineSheet";

// jsdom has no modal dialog: stand in for it.
HTMLDialogElement.prototype.showModal = function show() {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close = function close() {
  this.removeAttribute("open");
};
afterEach(cleanup);

function Sheet(p: { onCancel(): void; onDecline(r: string): void }) {
  return (
    <LocaleProvider>
      <DeclineSheet open title="Decline Jose Reyes's request"
        submitLabel="Decline request" onCancel={p.onCancel}
        onDecline={p.onDecline} />
    </LocaleProvider>
  );
}

describe("DeclineSheet", () => {
  it("opens with the Reason field focused", () => {
    render(<Sheet onCancel={vi.fn()} onDecline={vi.fn()} />);
    const field = screen.getByLabelText("Reason");
    expect(document.activeElement).toBe(field);
  });

  it("keeps Decline request disabled until the reason is valid", () => {
    render(<Sheet onCancel={vi.fn()} onDecline={vi.fn()} />);
    const submit = screen.getByRole("button", { name: "Decline request" });
    const field = screen.getByLabelText("Reason");
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(field, { target: { value: "ab" } });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(field, { target: { value: "abc" } });
    expect((submit as HTMLButtonElement).disabled).toBe(false);
    fireEvent.change(field, { target: { value: "x".repeat(201) } });
    expect((submit as HTMLButtonElement).disabled).toBe(true);
  });

  it("submits the trimmed reason when the form is sent", () => {
    const onDecline = vi.fn();
    render(<Sheet onCancel={vi.fn()} onDecline={onDecline} />);
    fireEvent.change(screen.getByLabelText("Reason"),
      { target: { value: "  Team cover needed  " } });
    fireEvent.submit(document.querySelector("form") as HTMLFormElement);
    expect(onDecline).toHaveBeenCalledWith("Team cover needed");
  });

  it("does not submit an invalid reason", () => {
    const onDecline = vi.fn();
    render(<Sheet onCancel={vi.fn()} onDecline={onDecline} />);
    fireEvent.change(screen.getByLabelText("Reason"),
      { target: { value: "a" } });
    fireEvent.submit(document.querySelector("form") as HTMLFormElement);
    expect(onDecline).not.toHaveBeenCalled();
  });

  it("Cancel closes with no decision", () => {
    const onCancel = vi.fn();
    const onDecline = vi.fn();
    render(<Sheet onCancel={onCancel} onDecline={onDecline} />);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDecline).not.toHaveBeenCalled();
  });
});
