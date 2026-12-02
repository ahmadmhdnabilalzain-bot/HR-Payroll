// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Card } from "../../src/ui/kit/Card";
import { StatTile } from "../../src/ui/kit/StatTile";

afterEach(() => cleanup());

describe("kit Card accessible names", () => {
  it("puts aria-label on the section element", () => {
    render(<Card as="section" ariaLabel="Pay run summary">x</Card>);
    const el = screen.getByRole("region", { name: "Pay run summary" });
    expect(el.tagName).toBe("SECTION");
    expect(el.getAttribute("aria-label")).toBe("Pay run summary");
  });

  it("puts aria-labelledby on the section element", () => {
    render(
      <>
        <h3 id="card-title-x">Expiries</h3>
        <Card as="section" labelledBy="card-title-x">x</Card>
      </>,
    );
    const el = screen.getByRole("region", { name: "Expiries" });
    expect(el.getAttribute("aria-labelledby")).toBe("card-title-x");
  });

  it("leaves both attributes off when no name is given", () => {
    const { container } = render(<Card>x</Card>);
    const el = container.firstElementChild as HTMLElement;
    expect(el.hasAttribute("aria-label")).toBe(false);
    expect(el.hasAttribute("aria-labelledby")).toBe(false);
  });

  it("names a linked card on the link itself", () => {
    render(<Card href="#/people" ariaLabel="All people">x</Card>);
    const link = screen.getByRole("link", { name: "All people" });
    expect(link.getAttribute("href")).toBe("#/people");
  });

  it("passes the name of a stat tile to its container", () => {
    const { container } = render(
      <StatTile label="Held pay" value="0" ariaLabel="Held pay tile" />,
    );
    const el = container.querySelector("[data-variant]") as HTMLElement;
    expect(el.getAttribute("aria-label")).toBe("Held pay tile");
  });
});
