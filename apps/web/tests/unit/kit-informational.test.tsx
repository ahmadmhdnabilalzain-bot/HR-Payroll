// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Card } from "../../src/ui/kit/Card";
import { StatTile } from "../../src/ui/kit/StatTile";

afterEach(() => cleanup());

/** The root element a kit component renders (the first child). */
function rootOf(container: HTMLElement): HTMLElement {
  const el = container.firstElementChild;
  if (!(el instanceof HTMLElement)) throw new Error("no root element");
  return el;
}

describe("kit Card informational", () => {
  it("carries data-static when informational is true", () => {
    const { container } = render(<Card informational>x</Card>);
    const el = rootOf(container);
    expect(el.hasAttribute("data-static")).toBe(true);
    expect(el.getAttribute("data-static")).toBe("");
  });

  it("has no data-static when informational is absent or false", () => {
    const { container: a } = render(<Card>x</Card>);
    expect(rootOf(a).hasAttribute("data-static")).toBe(false);
    cleanup();
    const { container: b } = render(<Card informational={false}>x</Card>);
    expect(rootOf(b).hasAttribute("data-static")).toBe(false);
  });

  it("keeps its names with informational set", () => {
    render(
      <Card as="section" informational ariaLabel="Leave summary">x</Card>,
    );
    const el = screen.getByRole("region", { name: "Leave summary" });
    expect(el.hasAttribute("data-static")).toBe(true);
  });
});

describe("kit StatTile flat", () => {
  it("is informational: data-static on its card", () => {
    const { container } = render(
      <StatTile flat label="Held pay" value="0" />,
    );
    expect(rootOf(container).hasAttribute("data-static")).toBe(true);
  });

  it("can switch informational off only when asked", () => {
    const { container } = render(
      <StatTile flat informational={false} label="Held pay" value="0" />,
    );
    expect(rootOf(container).hasAttribute("data-static")).toBe(false);
  });

  it("is not focusable and has no tabindex anywhere", () => {
    const { container } = render(
      <StatTile flat label="Held pay" value="0" sub="Out this run" />,
    );
    expect(container.querySelectorAll("[tabindex]")).toHaveLength(0);
  });

  it("has no button or link role", () => {
    render(<StatTile flat label="Held pay" value="0" />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("uses dl, dt and dd for its label and value", () => {
    const { container } = render(
      <StatTile flat label="Held pay" value="1,200" />,
    );
    const list = container.querySelector("dl");
    expect(list).not.toBeNull();
    expect(list?.querySelector("dt")?.textContent).toContain("Held pay");
    expect(list?.querySelector("dd")?.textContent).toBe("1,200");
  });

  it("has a hairline card and no shadow class", () => {
    const { container } = render(
      <StatTile flat label="Held pay" value="0" />,
    );
    const root = rootOf(container);
    expect(root.getAttribute("data-variant")).toBe("flat");
    const classes = [root, ...Array.from(root.querySelectorAll("*"))]
      .map((e) => e.getAttribute("class") ?? "")
      .join(" ");
    expect(classes).not.toMatch(/shadow|elevated/i);
  });

  it("names its container like the interactive tile", () => {
    const { container } = render(
      <StatTile flat label="Held pay" value="0" ariaLabel="Held pay tile" />,
    );
    expect(rootOf(container).getAttribute("aria-label")).toBe(
      "Held pay tile",
    );
  });
});

describe("kit StatTile interactive is unchanged", () => {
  it("has no data-static and an elevated card", () => {
    const { container } = render(<StatTile label="Held pay" value="0" />);
    const root = rootOf(container);
    expect(root.hasAttribute("data-static")).toBe(false);
    expect(root.getAttribute("data-variant")).toBe("elevated");
    expect(root.tagName).toBe("DIV");
  });

  it("is a link when href is given", () => {
    render(
      <StatTile label="Held pay" value="0" href="#/pay" ariaLabel="Pay" />,
    );
    const link = screen.getByRole("link", { name: "Pay" });
    expect(link.getAttribute("href")).toBe("#/pay");
    expect(link.hasAttribute("data-static")).toBe(false);
  });
});
