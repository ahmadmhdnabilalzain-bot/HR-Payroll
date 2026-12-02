// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { EmptyArt, type EmptyArtName } from "../../src/ui/kit/EmptyArt";
import { Empty } from "../../src/ui/templates/Empty";

afterEach(cleanup);

const NAMES: EmptyArtName[] = [
  "inbox", "calendar", "people", "documents", "chart", "search", "done"];

describe("EmptyArt", () => {
  it.each(NAMES)("draws %s as a decorative 120 x 96 svg", (name) => {
    const { container } = render(<EmptyArt name={name} />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("viewBox")).toBe("0 0 120 96");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(svg?.getAttribute("focusable")).toBe("false");
    expect(svg?.dataset["art"]).toBe(name);
    // One soft shape behind, and exactly one accent detail.
    expect(svg?.querySelectorAll("[class*='soft']").length).toBe(1);
    expect(svg?.querySelectorAll("[class*='accent']").length).toBe(1);
    // Colours only through classes: no inline fill or stroke.
    expect(svg?.innerHTML).not.toMatch(/(fill|stroke)="/);
  });
});

describe("Empty with art", () => {
  it("draws the art above the kicker", () => {
    const { container } = render(<LocaleProvider>
      <Empty title="No documents yet" art="documents" />
    </LocaleProvider>);
    const box = screen.getByRole("status");
    const svg = box.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(box.firstElementChild).toBe(svg);
    expect(box.dataset["art"]).toBe("true");
    expect(container.textContent).toContain("No documents yet");
  });

  it("draws nothing without it", () => {
    render(<LocaleProvider><Empty title="Nothing" /></LocaleProvider>);
    const box = screen.getByRole("status");
    expect(box.querySelector("svg")).toBeNull();
    expect(box.dataset["art"]).toBeUndefined();
  });
});
