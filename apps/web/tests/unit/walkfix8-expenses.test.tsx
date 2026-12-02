import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider } from "../../src/demo/state";
import { MyExpenses } from "../../src/home/extra/MyExpenses";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { source } from "../helpers/show";

afterEach(cleanup);

function mount() {
  return render(
    <LocaleProvider><DemoProvider source={source}><ToastProvider>
      <MyExpenses />
    </ToastProvider></DemoProvider></LocaleProvider>);
}

describe("walkfix 8 D: My expenses opens with the claim", () => {
  it("New claim comes before the receipt section in the page", () => {
    const { container } = mount();
    const newClaim = screen.getByRole("button", { name: "New claim" });
    const receipt = container.querySelector("details");
    expect(receipt).not.toBeNull();
    const after = newClaim.compareDocumentPosition(receipt!) &
      Node.DOCUMENT_POSITION_FOLLOWING;
    expect(after).toBeTruthy();
  });

  it("the receipt section is collapsed and named as a secondary action",
    () => {
      const { container } = mount();
      const receipt = container.querySelector("details")!;
      expect(receipt.open).toBe(false);
      expect(receipt.querySelector("summary")?.textContent)
        .toBe("Start from a receipt");
    });

  it("the reader's container sits inside the collapsed section only",
    () => {
      const { container } = mount();
      const receipt = container.querySelector("details")!;
      // The reader mounts inside the section (its text needs the reader
      // module, which the e2e spec covers); nothing else opens it.
      expect(receipt.children).toHaveLength(2);
      expect(receipt.children[1]!.tagName).toBe("DIV");
      expect(container.querySelectorAll("details")).toHaveLength(1);
    });
});
