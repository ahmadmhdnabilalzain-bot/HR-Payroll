// @vitest-environment jsdom
import {
  cleanup, fireEvent, render, screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import {
  RecordTabs, type RecordTab,
} from "../../src/ui/templates/RecordTabs";
import { readWeb } from "../helpers/files";
import { useFreshStory } from "../helpers/story";

afterEach(cleanup);
useFreshStory();

const tabs: RecordTab[] = [
  { id: "info", label: "Details", render: () => <p>Details body</p> },
  { id: "docs", label: "Documents", count: 3,
    render: () => <p>Documents body</p> },
];

const show = () => render(<DemoProvider source={buildDemoSource()}>
  <LocaleProvider>
    <RecordTabs title="Record" stats={[]} tabs={tabs} />
  </LocaleProvider>
</DemoProvider>);

describe("RecordTabs tabs", () => {
  it("keeps the tablist pattern", () => {
    show();
    expect(screen.getByRole("tablist")).toBeTruthy();
    const all = screen.getAllByRole("tab");
    expect(all).toHaveLength(2);
    expect(all[0]?.getAttribute("aria-selected")).toBe("true");
    expect(all[0]?.getAttribute("aria-controls")).toBe("tabpanel-info");
    expect(screen.getByRole("tabpanel").textContent)
      .toContain("Details body");
  });

  it("shows a count pill only where one is given", () => {
    show();
    const [first, second] = screen.getAllByRole("tab");
    expect(first?.querySelector("span")).toBeNull();
    expect(second?.textContent).toBe("Documents3");
    expect(second?.querySelector("span")?.textContent).toBe("3");
  });

  it("switches tab on click", () => {
    show();
    fireEvent.click(screen.getByRole("tab", { name: /Documents/ }));
    const second = screen.getAllByRole("tab")[1];
    expect(second?.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").textContent)
      .toContain("Documents body");
  });

  it("underlines the chosen tab in the accent, 44 px targets", () => {
    const flat = (f: string): string => readWeb(f).replace(/\s+/g, " ");
    const css = flat("src/ui/templates/templates.module.css");
    expect(css).toContain('.tabs button[aria-selected="true"] { '
      + "border-block-end-color: var(--color-accent);");
    expect(css).toMatch(/\.tabs button \{[^}]*min-block-size: 44px/);
    expect(css).toMatch(/\.tabCount \{[^}]*min-inline-size: 20px/);
    expect(flat("src/ui/TabsBar.module.css")).toContain(
      '.tab[data-active="true"] { '
      + "border-block-end-color: var(--color-accent);");
  });
});
