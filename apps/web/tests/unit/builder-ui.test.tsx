import { cleanup, fireEvent, render, screen, waitFor, within }
  from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BuilderPage, defFromHash } from "../../src/reports/builder/Builder";
import { datasetsFor } from "../../src/reports/builder/datasets";
import { DemoProvider } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import type { Role } from "../../src/demo/state";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

/** The gate is tested with its own file: here the page is always on. */
vi.mock("../../src/reports/builder/gate", () => ({
  BuilderGate: (p: { children: React.ReactNode }) => <>{p.children}</>,
}));

afterEach(cleanup);

const AMOUNT = /\d{1,3}(,\d{3})*\.\d{2}/;
const MASK = "••••••";

function Arabic(p: { children: React.ReactNode }) {
  const { setLang } = useLocale();
  useEffect(() => { setLang("ar"); return () => setLang("en"); },
    [setLang]);
  return <>{p.children}</>;
}

function show(role: Role, o: { hide?: boolean; ar?: boolean } = {}) {
  const page = <BuilderPage />;
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={o.hide === true}>
            {o.ar === true ? <Arabic>{page}</Arabic> : page}
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

/** Picks the first data source that has a money column, ticks it. */
async function withMoney(): Promise<void> {
  const sets = datasetsFor({ role: "hr", grants: [], hideAmounts: false });
  const ds = sets.find((d) => d.columns.some((c) => c.kind === "money"));
  expect(ds).toBeDefined();
  fireEvent.click(await screen.findByRole("button",
    { name: ds!.label.en }));
  for (const c of ds!.columns.filter((x) => x.kind === "money")) {
    const box = screen.queryByRole("checkbox",
      { name: `Show ${c.label.en}` }) as HTMLInputElement | null;
    if (box !== null && !box.checked) fireEvent.click(box);
  }
}

describe("report builder page", () => {
  it("HR sees amounts in the table", async () => {
    const { container } = show("hr");
    await withMoney();
    await waitFor(() => expect(container.textContent).toMatch(AMOUNT));
    expect(container.textContent).not.toContain(MASK);
  });

  it("Hide amounts masks the table and the totals", async () => {
    const { container } = show("hr", { hide: true });
    await withMoney();
    await waitFor(() => expect(container.textContent).toContain(MASK));
    expect(container.textContent).not.toMatch(AMOUNT);
    expect(screen.getByText(/Amounts are hidden/)).toBeTruthy();
  });

  it("the IT seat sees no money", async () => {
    const { container } = show("it");
    await screen.findByRole("heading", { name: "Report builder" });
    const first = screen.queryAllByRole("button", { pressed: false })[0];
    if (first !== undefined) fireEvent.click(first);
    expect(container.textContent).not.toMatch(AMOUNT);
  });

  it("a filter on a masked column says it was ignored", async () => {
    show("hr", { hide: true });
    await withMoney();
    fireEvent.click(screen.getByRole("button", { name: "Add a filter" }));
    const col = screen.getByRole("combobox",
      { name: "Filter 1 column" }) as HTMLSelectElement;
    const money = [...col.options].find((o) =>
      screen.queryByRole("checkbox", { name: `Show ${o.text}` }) !== null &&
      datasetsFor({ role: "hr", grants: [], hideAmounts: false })
        .some((d) => d.columns.some((c) =>
          c.label.en === o.text && c.kind === "money")));
    expect(money).toBeDefined();
    fireEvent.change(col, { target: { value: money!.value } });
    fireEvent.change(screen.getByRole("textbox",
      { name: "Filter 1 value" }), { target: { value: "1000" } });
    const notes = await screen.findByRole("list", { name: "Notes" });
    expect(within(notes).getAllByRole("listitem").length)
      .toBeGreaterThan(0);
  });

  it("every control has a name and can be reached by keyboard", async () => {
    show("hr");
    await withMoney();
    const named = (el: HTMLElement): string =>
      el.getAttribute("aria-label") ?? ((el as HTMLInputElement).labels?.[0]
        ?.textContent ?? el.textContent ?? "");
    for (const role of ["button", "checkbox", "combobox"] as const) {
      for (const el of screen.getAllByRole(role)) {
        expect([role, named(el).trim().length > 0]).toEqual([role, true]);
        expect(el.tabIndex).toBeGreaterThanOrEqual(0);
      }
    }
    const region = screen.getByRole("region", { name: "Report result" });
    expect(region.tabIndex).toBe(0);
  });

  it("loads a valid def from the hash and ignores a bad one", async () => {
    const v = { role: "hr" as const, grants: [], hideAmounts: false };
    const ds = datasetsFor(v)[0]!;
    const cols = [ds.columns.find((c) => c.kind === "text")!.id];
    const def = { dataset: ds.id, columns: cols, filters: [],
      groupBy: null, aggs: {}, sort: null, totals: false };
    const url = (d: unknown): string => `#/reports/builder?def=` +
      encodeURIComponent(JSON.stringify(d));
    expect(defFromHash(url(def), v)).toEqual(def);
    expect(defFromHash(url({ ...def, dataset: "nope" }), v)).toBeNull();
    expect(defFromHash(url({ ...def, columns: ["zz"] }), v)).toBeNull();
    expect(defFromHash("#/reports/builder?def=%7B", v)).toBeNull();
    window.location.hash = url(def);
    show("hr");
    const pressed = await screen.findByRole("button", { name: ds.label.en });
    expect(pressed.getAttribute("aria-pressed")).toBe("true");
    const box = screen.getByRole("checkbox", {
      name: `Show ${ds.columns.find((c) => c.id === cols[0])!.label.en}` });
    expect((box as HTMLInputElement).checked).toBe(true);
    window.location.hash = "";
  });

  it("renders in Arabic", async () => {
    const { container } = show("hr", { ar: true });
    await screen.findByRole("heading", { name: "منشئ التقارير" });
    expect(container.textContent).toMatch(/[؀-ۿ]/);
    expect(document.documentElement.dir).toBe("rtl");
  });
});
