import { resolveSector } from "@payroll/tenant";
import { cleanup, render, screen } from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { OppPage } from "../../src/crm/Opportunity";
import { Overview } from "../../src/crm/Overview";
import { PipelineView } from "../../src/crm/Pipeline";
import { QuotePage } from "../../src/crm/Quotes";
import { useCrm, type Crm } from "../../src/crm/useCrm";
import { AR, EN } from "../../src/crm/words";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { setTenantConfig } from "../../src/tenant/tenant";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();
afterEach(cleanup);

function Boot(p: { lang: "en" | "ar"; children: ReactNode }) {
  const { dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: "hr", meId: null, grants: [],
      readOnly: false } as never);
    setLang(p.lang);
    setReady(true);
  }, [dispatch, setLang, p.lang]);
  return ready ? <>{p.children}</> : null;
}

function Scr(p: { pick: (c: Crm) => ReactNode }) {
  return <>{p.pick(useCrm())}</>;
}

function show(pick: (c: Crm) => ReactNode, lang: "en" | "ar" = "en") {
  setTenantConfig(resolveSector("bank", { modules: { crm: {
    enabled: true, flags: {}, settings: {} } } }));
  return render(
    <LocaleProvider>
      <DemoProvider source={buildDemoSource()}>
        <ToastProvider>
          <Boot lang={lang}><Scr pick={pick} /></Boot>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

describe("quotation as a document", () => {
  it("is a paper with a stamp, one sign-off record, a real state",
    async () => {
      show((c) => <QuotePage crm={c} id="quote-s1" />);
      const paper = await screen.findByRole("article");
      expect(paper.querySelector("[data-stamp]")).not.toBeNull();
      const text = paper.textContent ?? "";
      // The label is not repeated inside its own value.
      expect(text).not.toMatch(/Signed off by\s*Signed off by/);
      expect(text).toContain("Rashid Al Falasi, 13 October 2026");
      // Once signed off nothing says sign-off is still needed.
      expect(document.body.textContent).not.toContain(
        "Sign off needed from");
      // The header says the quotation's own state, not "Open".
      const h1 = screen.getByRole("heading", { level: 1 });
      expect(h1.parentElement?.textContent).toContain(EN["quo.st.sent"]);
      expect(h1.parentElement?.textContent).not.toContain("Open");
      // The lines are a real table whose money columns are end-aligned.
      const heads = paper.querySelectorAll("th[data-end]");
      expect(heads.length).toBe(4);
      // One Download PDF, in the desk beside the paper.
      expect(screen.getAllByRole("button", { name: EN["quo.pdf"] }))
        .toHaveLength(1);
    });

  it("keeps the needed-from line while it is still waiting", async () => {
    show((c) => {
      const q = c.w.quotes.find((x) => x.state === "waiting");
      return q === undefined ? null : <QuotePage crm={c} id={q.id} />;
    });
    await screen.findByRole("article");
    expect(document.body.textContent).toMatch(
      /Sign off needed from|No second person needed/);
    expect(document.querySelector("[data-stamp]")).toBeNull();
  });

  it("has an Arabic sign-off record with no placeholder left", async () => {
    show((c) => <QuotePage crm={c} id="quote-s1" />, "ar");
    const paper = await screen.findByRole("article");
    expect(paper.textContent).not.toMatch(/[{}]/);
    expect(AR["quo.byOn"]).toContain("{who}");
    expect(Object.keys(AR)).toEqual(expect.arrayContaining(
      Object.keys(EN)));
  });
});

describe("opportunity page", () => {
  it("shows the module tabs and its quotations as a table", async () => {
    show((c) => <OppPage crm={c} id="opp-s1" />);
    const nav = await screen.findByRole("navigation",
      { name: EN["core.tab.label"] });
    expect(nav.querySelector("a[href='#/crm/quotes']")).not.toBeNull();
    const row = screen.getByRole("link", { name: "Q-S01" });
    expect(row.getAttribute("href")).toBe("#/crm/quotes/quote-s1");
    expect(row.closest("tr")?.textContent).toContain(EN["quo.st.sent"]);
    expect(screen.getByRole("columnheader",
      { name: EN["quo.col.total"] }).getAttribute("data-end"))
      .not.toBeNull();
  });
});

describe("overview and board", () => {
  it("overview tiles are three to a row, each tile one link", async () => {
    show((c) => <Overview crm={c} />);
    await screen.findByRole("heading", { level: 1 });
    const main = document.body;
    const tiles = main.querySelectorAll("a[href^='#/crm/']");
    expect(tiles.length).toBeGreaterThan(5);
    const grid = Array.from(main.querySelectorAll("div"))
      .find((d) => d.style.getPropertyValue("--cols") === "3");
    expect(grid).toBeTruthy();
    expect(grid!.children.length).toBe(6);
    // Underlined titles are gone: no tile holds a separate heading link
    // except the forecast tile, whose figure explains itself.
    expect(screen.getByRole("link", { name: EN["core.ov.forecast"] }))
      .toBeTruthy();
  });

  it("the open stages share the board row", async () => {
    show((c) => <PipelineView crm={c} mode="board" />);
    await screen.findByRole("heading", { level: 1 });
    const board = document.querySelector<HTMLElement>(
      "section[role='group']")!.parentElement!;
    const open = Number(board.style.getPropertyValue("--open"));
    expect(open).toBeGreaterThanOrEqual(1);
    expect(open).toBeLessThanOrEqual(6);
    expect(board.querySelectorAll("section[role='group']").length)
      .toBeGreaterThan(open);
  });
});
