import {
  cleanup, fireEvent, render, screen, within,
} from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { withViewer } from "../../src/pdf";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { lxOf, ReportPage, ReportsHome } from "../../src/crm/Reports";
import {
  buildReport,
  REPORT_IDS,
  type ReportId,
  weightedExplanation,
} from "../../src/crm/reportData";
import { crmReportPdf } from "../../src/crm/reportPdf";
import { useCrm } from "../../src/crm/useCrm";
import { AR, EN, sayIn } from "../../src/crm/words";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
afterEach(cleanup);

function Seat(p: { role: Role; grants?: string[]; ar?: boolean;
  hide?: boolean; children: ReactNode }) {
  const { dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: null,
      seatGrants: p.grants ?? [], readOnly: false } as never);
    if (p.hide === true) dispatch({ type: "toggle-amounts" });
    if (p.ar === true) setLang("ar");
    setReady(true);
  }, [dispatch, p.role, p.grants, p.ar, p.hide, setLang]);
  return ready ? <>{p.children}</> : null;
}

function Screen(p: { id: string | null }) {
  const crm = useCrm();
  return p.id === null ? <ReportsHome crm={crm} />
    : <ReportPage crm={crm} id={p.id} />;
}

function show(id: string | null, o: { role?: Role; grants?: string[];
  ar?: boolean; hide?: boolean } = {}) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <Seat role={o.role ?? "hr"} {...(o.grants === undefined ? {}
            : { grants: o.grants })} {...(o.ar === true ? { ar: true } : {})}
            {...(o.hide === true ? { hide: true } : {})}>
            <Screen id={id} /></Seat>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

/** The report's rows as the screen drew them, for the same crm. */
function Rows(p: { id: ReportId; out(x: unknown): void }) {
  const crm = useCrm();
  const d = buildReport(p.id, crm.w, crm.tpl, crm.today, lxOf(crm));
  p.out({ d, ex: weightedExplanation(crm.w, crm.tpl, lxOf(crm)), crm });
  return null;
}

function gather(id: ReportId, o: { ar?: boolean } = {}) {
  let got: { d: ReturnType<typeof buildReport>;
    ex: ReturnType<typeof weightedExplanation>;
    crm: ReturnType<typeof useCrm> } | null = null;
  render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <Seat role="hr" {...(o.ar === true ? { ar: true } : {})}>
          <Rows id={id} out={(x) => { got = x as typeof got; }} /></Seat>
      </DemoProvider>
    </LocaleProvider>);
  return got!;
}

describe("Reports home", () => {
  it("lists the five reports with a question each", async () => {
    show(null);
    await screen.findByRole("heading", { level: 1, name: EN["rep.title"] });
    for (const id of REPORT_IDS) {
      const link = screen.getByRole("link",
        { name: new RegExp(EN[`rep.${id}.name`]) });
      expect(link.getAttribute("href")).toBe(`#/crm/reports/${id}`);
      expect(link.textContent).toContain(EN[`rep.${id}.q`]);
    }
    expect(screen.getByText(EN["rep.note"])).toBeTruthy();
  });
});

describe("a report page", () => {
  for (const id of REPORT_IDS) {
    it(`${id} renders its figure, table and honest note`, async () => {
      const { container } = show(id);
      await screen.findByRole("heading", { level: 1,
        name: EN[`rep.${id}.name`] });
      expect(container.querySelector("table")).toBeTruthy();
      expect(container.querySelector("tbody tr")).toBeTruthy();
      expect(screen.getByText(new RegExp(EN["rep.note"].slice(0, 30))))
        .toBeTruthy();
      expect(screen.getByRole("button", { name: /PDF/ })).toBeTruthy();
    });
  }

  it("the forecast explain drawer opens and sums to the figure",
    async () => {
      const { container } = show("forecast");
      await screen.findByRole("heading", { level: 1 });
      const fig = container.querySelector<HTMLElement>(
        '[data-explain-src="crm:weighted"]')!;
      fireEvent.click(fig);
      const dlg = await screen.findByRole("dialog");
      const { ex } = gather("forecast");
      const sum = ex.steps.filter((s) => s.op === "add").reduce((n, s) =>
        n + (s.value?.kind === "money" ? s.value.fils : 0n), 0n);
      expect(ex.result.value).toEqual({ kind: "money", fils: sum });
      expect(within(dlg).getAllByText(/What we/).length)
        .toBeGreaterThan(0);
    });

  it("the win-rate figure has an explain drawer and date filters",
    async () => {
      const { container } = show("win-rate");
      await screen.findByRole("heading", { level: 1 });
      expect(container.querySelector('[data-explain-src="crm:win-rate"]'))
        .toBeTruthy();
      const from = screen.getByLabelText(EN["rep.f.from"]);
      fireEvent.change(from, { target: { value: "2099-01-01" } });
      expect(screen.getAllByText(EN["rep.fig.rateNone"]).length)
        .toBeGreaterThan(0);
    });

  it("hides every amount when Hide amounts is on", async () => {
    const { container } = show("pipeline", { hide: true });
    await screen.findByRole("heading", { level: 1 });
    expect(findMoney(container.textContent ?? "")).toEqual([]);
  });

  it("a read seat sees reports", async () => {
    show("pipeline", { role: "employee", grants: ["finance_officer"] });
    await screen.findByRole("heading", { level: 1,
      name: EN["rep.pipeline.name"] });
  });

  it("reads in Arabic with no raw keys", async () => {
    const { container } = show("activity", { ar: true });
    await screen.findByRole("heading", { level: 1 });
    expect(container.textContent).not.toMatch(/\brep\.[a-z]/);
    expect(AR["rep.activity.name"]).not.toBe(EN["rep.activity.name"]);
  });
});

describe("the PDF", () => {
  for (const id of REPORT_IDS) {
    it(`${id} builds in both languages from the screen's rows`, () => {
      const en = gather(id);
      const doc = crmReportPdf(en.d, "T", sayIn("en"), "en");
      expect(doc.kind).toBe("report");
      const t0 = doc.sections[0]?.table;
      expect(t0?.rows).toEqual(en.d.rows);
      expect(t0?.total).toEqual(en.d.total);
      expect(t0?.columns).toEqual(en.d.columns.map((c) => c.label));
      const ar = gather(id, { ar: true });
      const docAr = crmReportPdf(ar.d, "ت", sayIn("ar"), "ar");
      expect(docAr.lang).toBe("ar");
      expect(docAr.sections[0]?.table?.rows).toEqual(ar.d.rows);
      expect(docAr.sections[0]?.table?.columns.length)
        .toBe(t0?.columns.length);
    });
  }

  it("masks amounts for the IT manager and for Hide amounts", () => {
    const { d } = gather("pipeline");
    const doc = crmReportPdf(d, "T", sayIn("en"), "en");
    expect(withViewer(doc, { hideAmounts: false, role: "it" })
      .hideAmounts).toBe(true);
    expect(withViewer(doc, { hideAmounts: true, role: "hr" })
      .hideAmounts).toBe(true);
    expect(withViewer(doc, { hideAmounts: false, role: "hr" })
      .hideAmounts).toBe(false);
    expect(doc.sections[0]?.table?.money).toEqual([2, 4]);
  });
});
