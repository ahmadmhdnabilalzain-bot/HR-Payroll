import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CRM_TEMPLATES, type CrmTemplate } from "@payroll/contract";
import { CRM_INITIAL, type CrmState } from "../../src/crm/model";
import { TemplatesPage } from "../../src/crm/Templates";
import { allTemplates, resolveTemplate } from "../../src/crm/templates";
import type { Crm } from "../../src/crm/useCrm";
import { EN, sayIn } from "../../src/crm/words";
import type { CrmAction } from "../../src/crm/actions";

/** The page needs only a few bits of core: stand them in plainly. */
vi.mock("../../src/crm/bits", () => ({
  Page: (p: { title: string; children: ReactNode }) =>
    <div><h1>{p.title}</h1>{p.children}</div>,
  Amt: (p: { n: number }) => <span>{(p.n / 100).toFixed(2)}</span>,
  Empty: (p: { text: string }) => <p>{p.text}</p>,
  Panel: (p: { title: string; children: ReactNode }) => (
    <section><h3>{p.title}</h3>{p.children}</section>),
  AmountInput: (p: { label: string; value: string;
    onChange: (v: string) => void }) => (
    <label>{p.label}<input value={p.value}
      onChange={(e) => p.onChange(e.target.value)} /></label>),
  parseAmount: (t: string) => (/^\d+(\.\d{1,2})?$/.test(t.trim())
    ? Math.round(Number(t) * 100) : null),
}));

afterEach(cleanup);

const acts: CrmAction[] = [];

function Harness(p: { manage: boolean; lang: "en" | "ar";
  state?: CrmState }) {
  const [st, setSt] = useState<CrmState>(p.state ?? CRM_INITIAL);
  const say = sayIn(p.lang);
  const crm = {
    state: { crm: st }, say, lang: p.lang, me: "p1", today: "2026-11-30",
    canManage: p.manage, tpl: resolveTemplate(st),
    w: { opps: st.opps },
    label: (x: { en: string; ar: string }) => x[p.lang],
    word: (k: string) => (resolveTemplate(st).vocabulary as never as
      Record<string, { en: string; ar: string }>)[k]![p.lang],
    act: (a: CrmAction) => {
      acts.push(a);
      if (a.type === "crm-template-set") {
        setSt({ ...st, settings: { templateId: a.id, edits: null } });
      } else if (a.type === "crm-template-edit") {
        setSt({ ...st, settings: { ...st.settings, edits: a.edits } });
      } else if (a.type === "crm-template-add") {
        setSt({ ...st, customTemplates: [...st.customTemplates,
          a.template] });
      }
    },
  } as unknown as Crm;
  return <TemplatesPage crm={crm} />;
}

const show = (manage = true, lang: "en" | "ar" = "en",
  state?: CrmState) => {
  acts.length = 0;
  return render(<Harness manage={manage} lang={lang}
    {...(state === undefined ? {} : { state })} />);
};

const section = (name: RegExp) => within(
  screen.getByRole("heading", { name }).closest("section")!);

describe("CRM templates page", () => {
  it("shows the shipped templates and marks the one in force", () => {
    show();
    expect(screen.getByRole("heading", { level: 1,
      name: "CRM templates" })).toBeTruthy();
    const cards = section(/Choose your template/);
    for (const t of CRM_TEMPLATES) {
      expect(cards.getByRole("heading", { name: t.name.en })).toBeTruthy();
    }
    expect(CRM_TEMPLATES.length).toBeGreaterThanOrEqual(4);
    expect(cards.getAllByText("In force")).toHaveLength(1);
    expect(screen.getByText(/make no claim about any regulation/))
      .toBeTruthy();
  });

  it("states the consequence first, then switches on confirm", () => {
    show();
    const other = CRM_TEMPLATES.find((t) => t.id !== "bank-products")!;
    fireEvent.click(screen.getByRole("button",
      { name: `Use the template ${other.name.en}` }));
    expect(screen.getByText(/Records you already have keep their stage ids/))
      .toBeTruthy();
    expect(acts).toHaveLength(0);
    fireEvent.click(screen.getByRole("button",
      { name: `Switch to ${other.name.en}` }));
    expect(acts[0]).toMatchObject({ type: "crm-template-set",
      id: other.id, by: "p1", on: "2026-11-30" });
  });

  it("lists records whose stage is not in the template", () => {
    const opp = { id: "opp-9", name: "Old deal", stage: "gone" };
    show(true, "en", { ...CRM_INITIAL, opps: [opp] as never });
    const link = screen.getByRole("link", { name: /Old deal, stage gone/ });
    expect(link.getAttribute("href")).toBe("#/crm/opportunities/opp-9");
  });

  it("refuses a probability of 120 and does not dispatch", () => {
    show();
    const stages = section(/^Stages$/);
    fireEvent.change(stages.getByLabelText("Probability (0 to 100) (1)"),
      { target: { value: "120" } });
    expect(stages.getByRole("alert").textContent).toMatch(
      /probability: too high/);
    const save = stages.getByRole("button", { name: "Save" });
    expect((save as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(save);
    expect(acts).toHaveLength(0);
  });

  it("saves a valid stage edit as CrmTemplateEdits", () => {
    show();
    fireEvent.change(section(/^Stages$/).getByLabelText(
      "Label (English) (1)"), { target: { value: "Fresh lead" } });
    fireEvent.click(section(/^Stages$/).getByRole("button",
      { name: "Save" }));
    const a = acts[0]!;
    expect(a.type).toBe("crm-template-edit");
    if (a.type === "crm-template-edit") {
      expect(a.edits?.stages?.[0]?.label.en).toBe("Fresh lead");
    }
    expect(screen.getByRole("button", { name: "Reset to the template" }))
      .toBeTruthy();
    fireEvent.click(screen.getByRole("button",
      { name: "Reset to the template" }));
    expect(acts[1]).toMatchObject({ type: "crm-template-edit",
      edits: null });
  });

  it("blocks removing a stage below three", () => {
    show();
    const n = resolveTemplate(CRM_INITIAL).stages.length;
    for (let i = 0; i < n - 3; i += 1) {
      fireEvent.click(screen.getAllByRole("button",
        { name: /^Remove \(\d+\)$/ })[0]!);
    }
    expect(screen.getAllByRole("button", { name: /^Remove \(\d+\)$/ }))
      .toHaveLength(3);
    fireEvent.click(screen.getAllByRole("button",
      { name: /^Remove \(\d+\)$/ })[0]!);
    expect(screen.getByText("A template needs at least three stages."))
      .toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Remove \(\d+\)$/ }))
      .toHaveLength(3);
  });

  it("adds a fifth template pasted as data", () => {
    show();
    const fifth: CrmTemplate = { ...resolveTemplate(CRM_INITIAL),
      id: "clinics", name: { en: "Clinics", ar: "العيادات" } };
    const add = section(/Add a template from data/);
    const go = add.getByRole("button", { name: "Add template" });
    expect((go as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(add.getByLabelText("Template JSON"),
      { target: { value: JSON.stringify(fifth) } });
    fireEvent.click(add.getByRole("button", { name: "Check" }));
    expect(screen.getByText(/This template is valid: \d+ stages, \d+ fields/))
      .toBeTruthy();
    fireEvent.click(add.getByRole("button", { name: "Add template" }));
    expect(acts[0]).toMatchObject({ type: "crm-template-add" });
    expect(section(/Choose your template/).getByRole("heading",
      { name: "Clinics" })).toBeTruthy();
  });

  it("lists the issues of an invalid pasted template", () => {
    show();
    const bad = { ...resolveTemplate(CRM_INITIAL), stages: [] };
    const add = section(/Add a template from data/);
    fireEvent.change(add.getByLabelText("Template JSON"),
      { target: { value: JSON.stringify(bad) } });
    fireEvent.click(add.getByRole("button", { name: "Check" }));
    expect(add.getByRole("alert").textContent).toMatch(/Stage/);
    expect((add.getByRole("button", { name: "Add template" }) as
      HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(add.getByLabelText("Template JSON"),
      { target: { value: "{nope" } });
    fireEvent.click(add.getByRole("button", { name: "Check" }));
    expect(screen.getByText("This text is not valid JSON.")).toBeTruthy();
  });

  it("gives a rep or read seat no edit controls", () => {
    show(false);
    expect(screen.getByText(/Only a sales manager can change it/))
      .toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.getAllByText("In force")).toHaveLength(1);
  });

  it("reads in Arabic with no raw key", () => {
    const { container } = show(true, "ar");
    expect(screen.getByRole("heading", { level: 1,
      name: "قوالب إدارة العملاء" })).toBeTruthy();
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/\bset\.[a-z]/);
    expect(text).toContain("معمول به");
    expect(allTemplates(CRM_INITIAL).length).toBeGreaterThan(3);
  });

  it("has a word for every key in both languages", () => {
    for (const k of Object.keys(EN)) {
      if (!k.startsWith("set.")) continue;
      expect(sayIn("ar")(k as never)).not.toBe(k);
    }
  });
});
