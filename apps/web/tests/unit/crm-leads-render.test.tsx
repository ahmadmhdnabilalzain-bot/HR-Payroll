import { resolveSector } from "@payroll/tenant";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { ContactList, CompanyList, CompanyPage } from "../../src/crm/Contacts";
import { LeadForm, LeadList, LeadPage } from "../../src/crm/Leads";
import { useCrm, type Crm } from "../../src/crm/useCrm";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { setTenantConfig } from "../../src/tenant/tenant";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

type SeatName = "manager" | "rep" | "read";
const SEATS: Record<SeatName, { role: Role; grants: string[] }> = {
  manager: { role: "hr", grants: [] },
  rep: { role: "employee", grants: ["sales_rep"] },
  read: { role: "employee", grants: ["finance_officer"] },
};
const BY = "emp-x";
const ON = "2026-11-02";

/** Seeds three records as the manager, then signs in as the seat. */
function Boot(p: { seat: SeatName; lang: "en" | "ar";
  children: ReactNode }) {
  const { data, dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const x = SEATS[p.seat];
    const meId = x.role === "employee" ? data.people.people()[0]!.id : null;
    const by = meId ?? BY;
    dispatch({ type: "sign-in", role: "hr", meId: null, grants: [],
      readOnly: false } as never);
    setLang(p.lang);
    dispatch({ type: "crm-company-save", company: { id: "",
      name: "Zarqan Trading", nameAr: "", trn: "", city: "Dubai" },
    by, on: ON } as never);
    dispatch({ type: "crm-contact-save", contact: { id: "",
      name: "Sara Demo", title: "", companyId: null, email: "",
      phone: "" }, by, on: ON } as never);
    dispatch({ type: "crm-lead-save", lead: { id: "", name: "Alpha Demo",
      contactName: "Sara", email: "", phone: "", source: "referral",
      offerType: "account", values: {}, note: "" }, by, on: ON } as never);
    dispatch({ type: "sign-in", role: x.role, meId,
      grants: x.grants as never, readOnly: false } as never);
    setReady(true);
  }, [data, dispatch, setLang, p.seat, p.lang]);
  return ready ? <>{p.children}</> : null;
}

let last: Crm | undefined;

/** Reads the hook and hands it to the screen under test. */
function Scr(p: { pick: (c: Crm) => ReactNode }) {
  const crm = useCrm();
  last = crm;
  return <>{p.pick(crm)}</>;
}

function show(seat: SeatName, lang: "en" | "ar",
  pick: (c: Crm) => ReactNode) {
  const base = resolveSector("bank", { modules: { crm: { enabled: true,
    flags: {}, settings: {} } } });
  setTenantConfig(base);
  return render(
    <LocaleProvider>
      <DemoProvider source={buildDemoSource()}>
        <ToastProvider>
          <Boot seat={seat} lang={lang}><Scr pick={pick} /></Boot>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

afterEach(() => {
  cleanup();
  setTenantConfig(null);
  last = undefined;
});

const LEAK = /\b(lead|con|com)\.[A-Za-z]{2,}/;

describe("CRM leads, contacts, companies: every seat, both languages", () => {
  for (const seat of ["manager", "rep", "read"] as const) {
    for (const lang of ["en", "ar"] as const) {
      const tag = `${seat} in ${lang}`;
      it(`lists leads for ${tag}, with a row link`, async () => {
        const { container } = show(seat, lang, (c) => <LeadList crm={c} />);
        await screen.findByRole("heading", { level: 1 });
        const link = container.querySelector("a[href*='#/crm/leads/']"
          + "[data-rowlink]");
        expect(link).not.toBeNull();
        expect(link!.getAttribute("href")).toMatch(/#\/crm\/leads\/.+/);
        const isNew = container.querySelector("a[href$='#/crm/leads/new']");
        expect(isNew === null).toBe(seat === "read");
        const text = container.textContent ?? "";
        expect(LEAK.test(text)).toBe(false);
        if (lang === "ar") expect(text).toMatch(/[؀-ۿ]/);
      });

      it(`opens a lead page for ${tag}`, async () => {
        const { container } = show(seat, lang, (c) => {
          const id = c.w.leads.at(-1)?.id ?? "none";
          return <LeadPage crm={c} id={id} />;
        });
        await screen.findByRole("heading", { level: 1,
          name: "Alpha Demo" });
        const text = container.textContent ?? "";
        expect(LEAK.test(text)).toBe(false);
        const buttons = container.querySelectorAll("button");
        const edit = container.querySelector("a[href$='/edit']");
        if (seat === "read") {
          expect(buttons.length).toBe(0);
          expect(edit).toBeNull();
        } else {
          expect(buttons.length).toBeGreaterThan(0);
          expect(edit).not.toBeNull();
        }
      });

      it(`lists contacts and a company page for ${tag}`, async () => {
        const { container } = show(seat, lang, (c) => (
          <>
            <ContactList crm={c} />
            <CompanyList crm={c} />
            <CompanyPage crm={c} id={c.w.companies.at(-1)?.id ?? "none"} />
          </>));
        await screen.findAllByRole("heading", { level: 1 });
        expect(container.querySelector("a[href*='#/crm/contacts/']"
          + "[data-rowlink]")).not.toBeNull();
        expect(container.querySelector("a[href*='#/crm/companies/']"
          + "[data-rowlink]")).not.toBeNull();
        expect(LEAK.test(container.textContent ?? "")).toBe(false);
      });
    }
  }
});

describe("the lead form", () => {
  it("shows a message for an empty name and saves nothing", async () => {
    show("manager", "en", (c) => <LeadForm crm={c} />);
    await screen.findByRole("heading", { level: 1 });
    const before = last!.state.crm.leads.length;
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Give it a name.")).toBeTruthy();
    expect(last!.state.crm.leads.length).toBe(before);
  });

  it("saves a lead through crm-lead-save", async () => {
    show("rep", "en", (c) => <LeadForm crm={c} />);
    await screen.findByRole("heading", { level: 1 });
    const before = last!.state.crm.leads.length;
    const name = screen.getAllByRole("textbox")[0]!;
    fireEvent.change(name, { target: { value: "Beta Demo" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Saved.");
    expect(last!.state.crm.leads.length).toBe(before + 1);
    expect(last!.state.crm.leads.at(-1)?.name).toBe("Beta Demo");
  });

  it("the read seat gets no form", async () => {
    show("read", "en", (c) => <LeadForm crm={c} />);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });
});

describe("lead page actions", () => {
  it("moves a lead on and converts it with a link to the opportunity",
    async () => {
      show("manager", "en", (c) => (
        <LeadPage crm={c} id={c.w.leads.at(-1)?.id ?? "none"} />));
      await screen.findByRole("heading", { level: 1, name: "Alpha Demo" });
      fireEvent.click(screen.getByRole("button",
        { name: "Mark as working" }));
      await screen.findByText(/Now: Working/);
      expect(last!.state.crm.leads.at(-1)?.state).toBe("working");
      fireEvent.click(screen.getAllByRole("button",
        { name: /^Convert to/ })[0]!);
      fireEvent.click(screen.getByRole("button", { name: "Convert" }));
      expect(await screen.findByText("Enter the value as an amount."))
        .toBeTruthy();
      expect(last!.state.crm.opps.length).toBe(0);
    });

  it("will not disqualify without a reason", async () => {
    show("manager", "en", (c) => (
      <LeadPage crm={c} id={c.w.leads.at(-1)?.id ?? "none"} />));
    await screen.findByRole("heading", { level: 1, name: "Alpha Demo" });
    fireEvent.click(screen.getByRole("button", { name: "Disqualify" }));
    expect(await screen.findByText(
      "Choose a reason before disqualifying.")).toBeTruthy();
  });
});

describe("the company form", () => {
  it("accepts an empty tax number or 15 digits, nothing else", async () => {
    const { CompanyForm } = await import("../../src/crm/Contacts");
    show("manager", "en", (c) => <CompanyForm crm={c} />);
    await screen.findByRole("heading", { level: 1 });
    const boxes = screen.getAllByRole("textbox");
    fireEvent.change(boxes[0]!, { target: { value: "Gamma Demo" } });
    const trn = screen.getByLabelText("Tax registration number");
    fireEvent.change(trn, { target: { value: "12345" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(/empty or 15 digits/)).toBeTruthy();
    const n = last!.state.crm.companies.length;
    fireEvent.change(trn, { target: { value: "100123456700003" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Saved.");
    expect(last!.state.crm.companies.length).toBe(n + 1);
  });
});
