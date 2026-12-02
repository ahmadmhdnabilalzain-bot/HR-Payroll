import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { PtermsView } from "../../src/peopleterms/PtermsView";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

// jsdom has no modal dialog: stand in for it.
HTMLDialogElement.prototype.showModal = function show() {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close = function close() {
  this.removeAttribute("open");
};
afterEach(() => {
  cleanup();
  history.replaceState(null, "", location.pathname);
});

const d = buildDemoSource().at({});
const TODAY = d.people.asOf;
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const jose = personFor(d, "employee");

function Seed(p: { actions: Action[]; children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ok, setOk] = useState(false);
  useEffect(() => {
    for (const a of p.actions) dispatch(a);
    setOk(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return ok ? <>{p.children}</> : null;
}

function Probe() {
  const { state } = useDemo();
  return <p data-testid="probe">{state.ptChanges.map((c) =>
    c.status).join(",")}|{state.ptAssign.length}|{state.ptPolicy.length}
  </p>;
}

function page(role: Role, rest: string[], o: { hide?: boolean;
  seed?: Action[]; meId?: string } = {}) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={o.hide === true}
            {...(o.meId === undefined ? {} : { meId: o.meId })}>
            <Seed actions={o.seed ?? []}>
              <PtermsView rest={rest} />
              <Probe />
            </Seed>
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const T = { probationMonths: 3, contractNoticeDays: 60,
  probationEndDate: null, normalHoursPerDay: 9, shiftWorker: true };
const proposal: Action = { type: "pt-terms-propose", employeeId: jose,
  effectiveOn: "2026-12-01", terms: T, reason: "Shift pattern", by: hr,
  on: TODAY };
const signed: Action[] = [proposal, { type: "pt-terms-signoff",
  id: "ptc-1", by: gm, on: TODAY, role: "gm" }];

describe("policy page", () => {
  it("HR saves a new version with a cap; Hide amounts masks it",
    async () => {
      page("hr", [], { seed: [{ type: "pt-policy-save", effectiveOn: TODAY,
        by: hr, on: TODAY, values: { overtimeMinMinutes: 0,
          overtimeRoundMinutes: 1, overtimeRounding: "nearest",
          oneOffCap: "7654.00", unjustifiedDeductionDays: 1,
          accountsPolicy: "uae" } }] });
      const now = await screen.findByTestId("pt-policy-now");
      expect(now.textContent).toContain("7,654");
      fireEvent.change(screen.getByLabelText(
        "Overtime below this many minutes is not paid"),
      { target: { value: "15" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Save as a new version" }));
      expect(screen.getByTestId("probe").textContent).toBe("|0|2");
    });
  it("hidden amounts leave no digits of the cap", async () => {
    page("hr", [], { hide: true, seed: [{ type: "pt-policy-save",
      effectiveOn: TODAY, by: hr, on: TODAY, values: {
        overtimeMinMinutes: 0, overtimeRoundMinutes: 1,
        overtimeRounding: "nearest", oneOffCap: "7654.00",
        unjustifiedDeductionDays: 1, accountsPolicy: "uae" } }] });
    const now = await screen.findByTestId("pt-policy-now");
    expect(now.textContent).not.toContain("7,654");
  });
  it("the General manager reads and cannot save; IT is shut out",
    async () => {
      page("gm", []);
      await screen.findByTestId("pt-policy-now");
      expect(screen.queryByRole("button",
        { name: "Save as a new version" })).toBeNull();
      cleanup();
      page("it", []);
      expect((await screen.findAllByText(/^This page is (for|outside)/))[0])
        .toBeTruthy();
      cleanup();
      page("it", ["person", jose]);
      expect((await screen.findAllByText(/^This page is (for|outside)/))[0])
        .toBeTruthy();
    });
});

describe("a person's terms", () => {
  it("HR proposes; nothing is in force until the GM signs", async () => {
    page("hr", ["person", jose]);
    fireEvent.change(await screen.findByLabelText("Normal hours in a day",
      { selector: "#pt-hours" }), { target: { value: "9" } });
    fireEvent.change(screen.getByLabelText("In force from",
      { selector: "#pt-on" }), { target: { value: "2026-12-01" } });
    fireEvent.click(screen.getByRole("button",
      { name: "Send for sign-off" }));
    expect(screen.getByRole("alert").textContent)
      .toContain("Write the reason");
    fireEvent.change(screen.getByLabelText("Reason for the change"),
      { target: { value: "Shift pattern" } });
    fireEvent.click(screen.getByRole("button",
      { name: "Send for sign-off" }));
    expect(screen.getByTestId("probe").textContent).toBe("proposed|0|0");
    const facts = screen.getByTestId("pt-in-force");
    expect(facts.textContent).toContain("On the file");
    expect(screen.getByRole("button", { name: "Take back" })).toBeTruthy();
  });
  it("the GM signs off; the version shows who and when", async () => {
    page("gm", ["person", jose], { seed: [proposal] });
    fireEvent.click(await screen.findByRole("button",
      { name: "Sign off" }));
    expect(screen.getByTestId("probe").textContent).toBe("signed|0|0");
    expect(screen.getByTestId("pt-version-ptc-1").textContent)
      .toContain("Signed off");
  });
  it("the GM can decline with a reason; the terms stay on the file",
    async () => {
      page("gm", ["person", jose], { seed: [proposal] });
      fireEvent.click(await screen.findByRole("button",
        { name: "Decline" }));
      fireEvent.change(screen.getByRole("textbox", { name: "Reason" }),
        { target: { value: "Hours do not fit the rota" } });
      const submit = screen.getAllByRole("button", { name: "Decline" });
      fireEvent.click(submit.at(-1)!);
      expect(screen.getByTestId("probe").textContent).toBe("declined|0|0");
    });
  it("the explain drawer opens from the terms", async () => {
    page("hr", ["person", jose], { seed: signed });
    fireEvent.click(await screen.findByRole("button",
      { name: "Explain these terms" }));
    expect(location.search).toContain("drawer=pt-terms");
  });
  it("a person reads their own terms, signed ones only, no forms",
    async () => {
      page("employee", [], { seed: [...signed, { ...proposal,
        effectiveOn: "2027-06-01" }] });
      expect(await screen.findByRole("heading", { level: 1 }))
        .toBeTruthy();
      expect(screen.getByText("My terms", { selector: "h1" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Send for sign-off" }))
        .toBeNull();
      expect(screen.queryByRole("button", { name: "Take back" }))
        .toBeNull();
      expect(within(screen.getByTestId("pt-versions"))
        .getAllByRole("listitem")).toHaveLength(1);
    });
  it("a person cannot open someone else", async () => {
    page("employee", ["person", gm]);
    expect(await screen.findByText(
      "This person is not here, or you may not open them.")).toBeTruthy();
  });
});

describe("categories", () => {
  it("HR places a person; the person list marks contingent staff",
    async () => {
      page("hr", ["person", jose]);
      fireEvent.change(await screen.findByLabelText("Category",
        { selector: "#pt-pick" }), { target: { value: "contingent" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Place in this category" }));
      expect(screen.getByTestId("probe").textContent).toBe("|1|0");
      expect(screen.getByTestId("pt-category").textContent)
        .toContain("Contingent");
      fireEvent.click(screen.getByRole("button",
        { name: "Take back the last category" }));
      expect(screen.getByTestId("pt-category").textContent)
        .toContain("(taken back)");
    });
  it("the list shows the mark and the report drills to people",
    async () => {
      const seed: Action[] = [{ type: "pt-cat-assign", employeeId: jose,
        categoryId: "contingent", effectiveOn: "2026-01-01", by: hr,
        on: TODAY }];
      page("hr", ["people"], { seed });
      const row = await screen.findByTestId(`pt-row-${jose}`);
      expect(row.textContent).toContain("Contingent");
      cleanup();
      page("hr", ["report"], { seed });
      const rep = await screen.findByTestId("pt-report-contingent");
      expect(rep.textContent).toContain("1 people");
      expect(rep.querySelector("a")?.getAttribute("href"))
        .toBe("#/pterms/category/contingent");
      cleanup();
      page("hr", ["category", "contingent"], { seed });
      expect((await screen.findByTestId("pt-drill")).textContent)
        .toContain(d.people.person(jose)!.name.en);
    });
  it("HR adds a category and saves a version", async () => {
    page("hr", ["categories"]);
    fireEvent.click(await screen.findByRole("button",
      { name: "Add a category" }));
    expect(screen.getByTestId("pt-cat-cat-6")).toBeTruthy();
    fireEvent.click(screen.getByRole("button",
      { name: "Save as a new version" }));
    cleanup();
  });
});
