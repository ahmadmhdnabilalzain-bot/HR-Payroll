// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { CalendarCheck, FileText } from "lucide-react";
import { afterEach, describe, expect, it } from "vitest";
import { Timeline, type TimelineItem } from "../../src/ui/kit/Timeline";
import { readWeb } from "../helpers/files";

afterEach(cleanup);

const items: TimelineItem[] = [
  { id: "a", date: "3 Mar 2026", title: "Leave requested", icon: FileText,
    meta: "Aisha" },
  { id: "b", date: "4 Mar 2026", title: "Leave signed off",
    body: "Ten days in April.", icon: CalendarCheck, tone: "positive",
    href: "/time-off/b" },
];

describe("Timeline", () => {
  it("is a labelled ordered list with one item per entry", () => {
    render(<Timeline label="History" items={items} />);
    const list = screen.getByRole("list", { name: "History" });
    expect(list.tagName).toBe("OL");
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(rows[0]?.textContent).toContain("3 Mar 2026");
    expect(rows[0]?.textContent).toContain("Leave requested");
    expect(rows[0]?.textContent).toContain("Aisha");
    expect(rows[1]?.textContent).toContain("Ten days in April.");
  });

  it("defaults to the neutral tone and keeps the given one", () => {
    render(<Timeline label="History" items={items} />);
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]?.dataset["tone"]).toBe("neutral");
    expect(rows[1]?.dataset["tone"]).toBe("positive");
  });

  it("makes the whole card a link when given an href", () => {
    render(<Timeline label="History" items={items} />);
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toBe("/time-off/b");
    expect(link.textContent).toContain("Leave signed off");
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });

  it("marks an information-only entry data-static, a link entry not", () => {
    render(<Timeline label="History" items={[
      { id: "c", date: "1 Jan 2020", title: "Joined as Analyst",
        icon: FileText, informational: true },
      ...items,
    ]} />);
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]?.hasAttribute("data-static")).toBe(true);
    expect(rows[1]?.hasAttribute("data-static")).toBe(false);
    expect(rows[2]?.hasAttribute("data-static")).toBe(false);
  });

  it("hides the icon nodes from assistive technology", () => {
    const { container } = render(<Timeline label="History"
      items={items} />);
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBe(2);
    svgs.forEach((x) => {
      expect(x.closest("[aria-hidden='true']")).not.toBeNull();
    });
  });

  it("marks the dense variant", () => {
    render(<Timeline label="History" items={items} dense />);
    expect(screen.getByRole("list").dataset["dense"]).toBe("true");
  });

  it("animates only when motion is welcome, hover only on hover "
    + "screens, with a 44 px card", () => {
    const css = readWeb("src/ui/kit/Timeline.module.css");
    const anim = css.indexOf("animation:");
    const media = css.indexOf("prefers-reduced-motion: no-preference");
    expect(media).toBeGreaterThan(-1);
    expect(anim).toBeGreaterThan(media);
    expect(css).toMatch(/both;/);
    const hover = css.indexOf(":hover");
    expect(hover).toBeGreaterThan(css.indexOf("@media (hover: hover)"));
    expect(css).toMatch(/min-block-size: 44px/);
    expect(css).toMatch(/outline: var\(--focus-w\) solid/);
  });
});
