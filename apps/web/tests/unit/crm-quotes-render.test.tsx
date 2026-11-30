import {
  act, cleanup, fireEvent, render, screen, within,
} from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { quoteTotals } from "@payroll/engine/crm";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { QuoteEditor, QuoteList, QuotePage } from "../../src/crm/Quotes";
import { setSalesPort } from "../../src/crm/ports";
import { useCrm, type Crm } from "../../src/crm/useCrm";
import { AR, EN } from "../../src/crm/words";
import { ToastProvider } from "../../src/ui/Toast";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
afterEach(cleanup);

const hold: { crm: Crm | null } = { crm: null };
const crm = (): Crm => hold.crm!;

function Seat(p: { role: Role; grants?: string[]; ar?: boolean;
  children: ReactNode }) {
  const { dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: null,
      seatGrants: p.grants ?? [], readOnly: false } as never);
    if (p.ar === true) setLang("ar");
    setReady(true);
  }, [dispatch, p.role, p.grants, p.ar, setLang]);
  return ready ? <>{p.children}</> : null;
}

type Which = { k: "list" } | { k: "new"; opp: string }
  | { k: "page"; id: string };

const nav: { go: (w: Which) => void } = { go: () => {} };
const open = (w: Which): void => { act(() => nav.go(w)); };

function Screen(p: { which: Which }) {
  const c = useCrm();
  const [w, setW] = useState<Which>(p.which);
  hold.crm = c;
  nav.go = setW;
  return w.k === "list" ? <QuoteList crm={c} />
    : w.k === "new" ? <QuoteEditor crm={c} oppId={w.opp} />
      : <QuotePage crm={c} id={w.id} />;
}

function show(which: Which, role: Role = "hr",
  o: { grants?: string[]; ar?: boolean } = {}) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <Seat role={role} {...o}><Screen which={which} /></Seat>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const money = (n: number): string => (n / 100).toLocaleString("en-US",
  { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** The seeded opportunity every quote below hangs on. */
const oppOf = (): string => crm().w.opps[0]!.id;
const topTier = (): number => crm().tpl.quote.tiers.at(-1)!.minTotal;
const lineAt = (unit: number) => [{ offerType: crm().tpl.offerTypes[0]!.id,
  description: "Annual package", qtyMilli: 1000, unit, discountBp: 0 }];

/** Makes a draft with one line, as the signed-in person. */
function draft(unit: number): string {
  const n = crm().state.crm.quotes.length;
  act(() => crm().act({ type: "crm-quote-save", by: crm().me,
    on: crm().today, quote: { id: "", oppId: oppOf(),
      lines: lineAt(unit), validUntil: "2026-12-31", note: "" } }));
  return crm().state.crm.quotes[n]!.id;
}

describe("Quotations", () => {
  it("lists quotations with reference, state, total and a row link",
    async () => {
      show({ k: "list" });
      await screen.findByRole("heading", { level: 1 });
      const id = draft(1_250_000);
      const row = (await screen.findAllByRole("link"))
        .find((a) => a.getAttribute("href")?.endsWith(`/quotes/${id}`));
      expect(row).toBeTruthy();
      const q = crm().w.quotes.find((x) => x.id === id)!;
      expect(row!.textContent).toContain(q.ref);
      expect(row!.textContent).toContain(EN["quo.st.draft"]);
      const t = quoteTotals(lineAt(1_250_000).map((l, i) => ({
        id: String(i), ...l })), crm().tpl.quote.vatPercent);
      expect(row!.textContent).toContain(money(t.total));
      fireEvent.click(screen.getByRole("button",
        { name: EN["quo.st.waiting"] }));
      expect(screen.queryByText(q.ref)).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: EN["quo.mine"] }));
      expect(screen.queryByText(q.ref)).toBeNull();
    });

  it("the editor's totals match the engine and the banner follows",
    async () => {
      show({ k: "list" });
      await screen.findByRole("heading", { level: 1 });
      open({ k: "new", opp: oppOf() });
      await screen.findByText(EN["quo.subtotal"]);
      const inputs = (): HTMLInputElement[] =>
        Array.from(document.querySelectorAll("fieldset input"));
      const [desc, qty, unit, disc] = inputs() as [HTMLInputElement,
        HTMLInputElement, HTMLInputElement, HTMLInputElement];
      fireEvent.change(desc, { target: { value: "Package" } });
      fireEvent.change(qty, { target: { value: "2.5" } });
      fireEvent.change(unit, { target: { value: "100.00" } });
      fireEvent.change(disc, { target: { value: "10" } });
      const t = quoteTotals([{ id: "x", qtyMilli: 2500, unit: 10_000,
        discountBp: 1000 }], crm().tpl.quote.vatPercent);
      const text = document.body.textContent ?? "";
      for (const n of [t.subtotal, t.discount, t.vat, t.total]) {
        expect(text).toContain(money(n));
      }
      expect(text).toContain(EN["quo.noSecond"]);
      fireEvent.change(unit, { target: {
        value: money(topTier()).replace(/,/g, "") } });
      expect(document.body.textContent).toContain("needs sign off by");
    });

  it("refuses your own sign-off with the plain sentence", async () => {
    show({ k: "list" });
    await screen.findByRole("heading", { level: 1 });
    const id = draft(topTier());
    act(() => crm().act({ type: "crm-quote-submit", id, by: crm().me,
      on: crm().today }));
    open({ k: "page", id });
    expect(await screen.findByText(EN["quo.own"])).toBeTruthy();
    expect(screen.queryByRole("button", { name: EN["quo.signOff"] }))
      .toBeNull();
  });

  it("converts in one click and shows the ids and the honest line",
    async () => {
      show({ k: "list" });
      await screen.findByRole("heading", { level: 1 });
      const id = draft(topTier());
      const by = "someone-else";
      const on = crm().today;
      act(() => {
        crm().act({ type: "crm-quote-submit", id, by: crm().me, on });
      });
      act(() => crm().dispatch({ type: "sign-in", role: "gm", meId: null,
        seatGrants: [], readOnly: false } as never));
      act(() => crm().act({ type: "crm-quote-decide", id,
        verdict: "sign-off", reason: "", by, on }));
      for (const k of crm().tpl.quote.sendRequires) {
        act(() => crm().act({ type: "crm-attach", recordKind: "quote",
          recordId: id, kind: k, name: "file.pdf", by: crm().me, on }));
      }
      act(() => crm().act({ type: "crm-quote-send", id, by: crm().me,
        on }));
      act(() => crm().act({ type: "crm-quote-answer", id,
        verdict: "accepted", by: crm().me, on }));
      // The fallback line: the wiring module's real sales port is off.
      setSalesPort(null);
      open({ k: "page", id });
      fireEvent.click(await screen.findByRole("button",
        { name: EN["quo.convert"] }));
      const q = crm().w.quotes.find((x) => x.id === id)!;
      expect(q.state).toBe("converted");
      const box = await screen.findByText(EN["quo.convDone"]);
      const text = box.parentElement!.textContent ?? "";
      expect(text).toContain(q.customerId!);
      expect(text).toContain(q.invoiceDraftId!);
      expect(text).toContain(EN["quo.honest"]);
      expect(text).toContain(EN["quo.viaFallback"]);
    });

  it("a read seat sees quotes and the PDF, but no action buttons",
    async () => {
      show({ k: "list" }, "hr");
      await screen.findByRole("heading", { level: 1 });
      const id = draft(50_000);
      act(() => crm().dispatch({ type: "sign-in", role: "employee",
        meId: null, seatGrants: ["finance_officer"],
        readOnly: false } as never));
      open({ k: "page", id });
      await screen.findByText(EN["quo.subtotal"]);
      expect(screen.getByRole("button", { name: EN["quo.pdf"] }))
        .toBeTruthy();
      for (const k of ["quo.submit", "quo.edit", "quo.send", "quo.revise",
        "quo.signOff", "quo.convert"] as const) {
        expect(screen.queryByRole("button", { name: EN[k] })).toBeNull();
      }
      expect(screen.getByText(EN["quo.readOnly"])).toBeTruthy();
    });

  it("reads in Arabic with no raw keys", async () => {
    show({ k: "list" }, "hr", { ar: true });
    await screen.findByRole("heading", { level: 1 });
    const id = draft(50_000);
    open({ k: "page", id });
    const container = document.body;
    await screen.findByText(AR["quo.subtotal"]);
    expect(within(container).queryByText(EN["quo.subtotal"])).toBeNull();
    expect(container.textContent).not.toMatch(/\bquo\.[a-z.-]+/);
    expect(AR["quo.own"]).not.toBe(EN["quo.own"]);
  });

  it("has no raw keys and the same placeholders in both languages", () => {
    const hole = /\{(\w+)\}/g;
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      const a = (EN[k].match(hole) ?? []).sort().join();
      const b = (AR[k].match(hole) ?? []).sort().join();
      expect(b, k).toBe(a);
      expect(AR[k]).not.toMatch(/approved/i);
      expect(EN[k]).not.toMatch(/approved/i);
    }
  });
});
