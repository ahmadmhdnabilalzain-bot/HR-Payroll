// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Card } from "../../src/ui/kit/Card";

afterEach(() => cleanup());

/** The root element a kit component renders (the first child). */
function rootOf(container: HTMLElement): HTMLElement {
  const el = container.firstElementChild;
  if (!(el instanceof HTMLElement)) throw new Error("no root element");
  return el;
}

describe("kit Card container", () => {
  it("carries data-static-self when container is true", () => {
    const { container } = render(<Card container>x</Card>);
    const el = rootOf(container);
    expect(el.hasAttribute("data-static-self")).toBe(true);
    expect(el.getAttribute("data-static-self")).toBe("");
  });

  it("has no data-static-self when container is absent or false", () => {
    const { container: a } = render(<Card>x</Card>);
    expect(rootOf(a).hasAttribute("data-static-self")).toBe(false);
    cleanup();
    const { container: b } = render(<Card container={false}>x</Card>);
    expect(rootOf(b).hasAttribute("data-static-self")).toBe(false);
  });

  it("never sets data-static, which is informational's mark", () => {
    const { container } = render(<Card container>x</Card>);
    expect(rootOf(container).hasAttribute("data-static")).toBe(false);
  });

  it("gives way to informational: both set means data-static only", () => {
    const { container } = render(<Card container informational>x</Card>);
    const el = rootOf(container);
    expect(el.hasAttribute("data-static")).toBe(true);
    expect(el.hasAttribute("data-static-self")).toBe(false);
  });

  it("keeps its visual classes and names with container set", () => {
    const { container: plain } = render(
      <Card as="section" ariaLabel="Swap requests">x</Card>,
    );
    const { container: boxed } = render(
      <Card as="section" container ariaLabel="Swap requests">x</Card>,
    );
    const a = rootOf(plain);
    const b = rootOf(boxed);
    expect(b.className).toBe(a.className);
    expect(b.getAttribute("data-variant")).toBe(a.getAttribute("data-variant"));
    expect(b.getAttribute("aria-label")).toBe("Swap requests");
  });
});
