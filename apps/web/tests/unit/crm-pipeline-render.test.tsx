import { resolveSector } from "@payroll/tenant";
import { cleanup, fireEvent, render, screen, waitFor, within }
  from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { ActivityList } from "../../src/crm/Activities";
import { OppForm, OppPage } from "../../src/crm/Opportunity";
import { PipelineView } from "../../src/crm/Pipeline";
import { moveCheck } from "../../src/crm/state";
import { useCrm, type Crm } from "../../src/crm/useCrm";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { setTenantConfig } from "../../src/tenant/tenant";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

// jsdom has no <dialog>.showModal: open the element instead.
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

type SeatName = "manager" | "rep" | "read";
const SEATS: Record<SeatName, { role: Role; grants: string[] }> = {
  manager: { role: "hr", grants: [] },
  rep: { role: "employee", grants: ["sales_rep"] },
  read: { role: "employee", grants: ["finance_officer"] },
};
const BY = "emp-x";
const ON = "2026-11-02";

/** Signs in as a seat, sets the language, seeds an opportunity. */
function Boot(p: { seat: SeatName; lang: "en" | "ar";
  children: ReactNode }) {
  const { dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const x = SEATS[p.seat];
    dispatch({ type: "sign-in", role: x.role, meId: null,
      grants: x.grants as never, readOnly: false } as never);
    setLang(p.lang);
    dispatch({ type: "crm-opp-save", by: BY, on: ON, opp: {
      id: "", name: "Gamma Demo", companyId: null, contactId: null,
      offerType: "card", value: 1_000_000, closeBy: "2026-12-31",
      values: {}, note: "", termMonths: 12 } } as never);
    setReady(true);
  }, [dispatch, setLang, p.seat, p.lang]);
  return ready ? <>{p.children}</> : null;
}

let last: Crm | undefined;

function Scr(p: { pick: (c: Crm) => ReactNode }) {
  const crm = useCrm();
  last = crm;
  return <>{p.pick(crm)}</>;
}

function show(seat: SeatName, lang: "en" | "ar",
  pick: (c: Crm) => ReactNode) {
  setTenantConfig(resolveSector("bank", { modules: { crm: {
    enabled: true, flags: {}, settings: {} } } }));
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

const LEAK = /\b(pipe|opp|act)\.[A-Za-z]{2,}/;
const ARABIC = /[؀-ۿ]/;
const mine = (c: Crm) => c.w.opps.find((o) => o.name === "Gamma Demo")
  ?? c.w.opps[0]!;
const board = (c: Crm) => <PipelineView crm={c} mode="board" />;

describe("the board and the list: every seat, both languages", () => {
  for (const seat of ["manager", "rep", "read"] as const) {
    for (const lang of ["en", "ar"] as const) {
      const tag = `${seat} in ${lang}`;
      it(`draws one column per stage for ${tag}`, async () => {
        const { container } = show(seat, lang, board);
        await screen.findByRole("heading", { level: 1 });
        const stages = last!.tpl.stages;
        const cols = container.querySelectorAll("section[aria-label]");
        expect(cols.length).toBe(stages.length);
        const heads = [...container.querySelectorAll("section h2")]
          .map((h) => h.textContent);
        expect(heads).toEqual(stages.map((s) => last!.label(s.label)));
        const text = container.textContent ?? "";
        expect(LEAK.test(text)).toBe(false);
        if (lang === "ar") expect(text).toMatch(ARABIC);
        const moves = container.querySelectorAll("select");
        expect(moves.length > 0).toBe(seat !== "read");
      });

      it(`lists and sorts for ${tag}`, async () => {
        const { container } = show(seat, lang, (c) => (
          <PipelineView crm={c} mode="list" />));
        await screen.findByRole("heading", { level: 1 });
        expect(container.querySelector("table")).not.toBeNull();
        expect(container.querySelector("a[href*='#/crm/opportunities/']"))
          .not.toBeNull();
        const sort = container.querySelector("th button")!;
        fireEvent.click(sort);
        expect(container.querySelector("th[aria-sort=ascending],"
          + "th[aria-sort=descending]")).not.toBeNull();
        expect(LEAK.test(container.textContent ?? "")).toBe(false);
        const moves = container.querySelectorAll("tbody select");
        expect(moves.length > 0).toBe(seat !== "read");
      });
    }
  }
});

describe("moving an opportunity", () => {
  const moveTo = (stage: string) => {
    const sel = screen.getAllByLabelText(/Gamma Demo/).find((e) =>
      e.tagName === "SELECT")!;
    fireEvent.change(sel, { target: { value: stage } });
  };

  it("a Move to dispatches crm-opp-move", async () => {
    show("manager", "en", board);
    await screen.findByRole("heading", { level: 1 });
    const c = last!;
    const o = mine(c);
    const to = c.tpl.stages.find((s) => s.kind === "open"
      && s.id !== o.stage && moveCheck(c.state.crm, o.id, s.id).ok);
    expect(to).toBeDefined();
    moveTo(to!.id);
    await waitFor(() => expect(mine(last!).stage).toBe(to!.id));
  });

  it("a blocked move names what is missing and moves nothing",
    async () => {
      const { container } = show("manager", "en", board);
      await screen.findByRole("heading", { level: 1 });
      const c = last!;
      const o = mine(c);
      const to = c.tpl.stages.find((s) => s.id !== o.stage
        && !moveCheck(c.state.crm, o.id, s.id).ok);
      expect(to).toBeDefined();
      moveTo(to!.id);
      const alert = await screen.findByRole("alert");
      const lack = moveCheck(c.state.crm, o.id, to!.id);
      const first = lack.ok ? "" : lack.missingAttachments[0] !== undefined
        ? c.label(c.tpl.attachmentKinds.find((k) =>
          k.id === lack.missingAttachments[0])!.label)
        : c.label(c.tpl.fields.find((f) =>
          f.key === lack.missingFields[0])!.label);
      expect(alert.textContent).toContain(first);
      expect(within(alert).getByRole("link").getAttribute("href"))
        .toContain(`#/crm/opportunities/${o.id}`);
      expect(mine(last!).stage).toBe(o.stage);
      expect(container.textContent).not.toMatch(/Moved/);
    });

  it("a lost move needs a reason", async () => {
    show("manager", "en", board);
    await screen.findByRole("heading", { level: 1 });
    const c = last!;
    const o = mine(c);
    const lost = c.tpl.stages.find((s) => s.kind === "lost"
      && moveCheck(c.state.crm, o.id, s.id).ok);
    expect(lost).toBeDefined();
    moveTo(lost!.id);
    const confirm = (await screen.findByRole("button",
      { name: "Mark as lost", hidden: true })) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    expect(mine(last!).stage).toBe(o.stage);
    const why = screen.getByLabelText("Reason") as HTMLSelectElement;
    fireEvent.change(why, { target: { value: c.tpl.lostReasons[0]!.id } });
    expect(confirm.disabled).toBe(false);
    fireEvent.click(confirm);
    await waitFor(() => expect(mine(last!).stage).toBe(lost!.id));
    expect(mine(last!).lostReason).toBe(c.tpl.lostReasons[0]!.id);
  });
});

describe("the opportunity page and form", () => {
  for (const seat of ["manager", "read"] as const) {
    for (const lang of ["en", "ar"] as const) {
      it(`reads for ${seat} in ${lang}`, async () => {
        const { container } = show(seat, lang, (c) => (
          <OppPage crm={c} id={mine(c).id} />));
        await screen.findByRole("heading", { level: 1,
          name: mine(last!).name });
        const text = container.textContent ?? "";
        expect(LEAK.test(text)).toBe(false);
        if (lang === "ar") expect(text).toMatch(ARABIC);
        const edit = container.querySelector("a[href$='/edit']");
        expect(edit === null).toBe(seat === "read");
        expect(container.querySelector(
          "a[href*='#/crm/pipeline']")).not.toBeNull();
      });
    }
  }

  it("the form refuses an empty name and saves a valid one",
    async () => {
      show("manager", "en", (c) => <OppForm crm={c} />);
      await screen.findByRole("heading", { level: 1 });
      const before = last!.w.opps.length;
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      expect((await screen.findAllByRole("alert")).length).toBeGreaterThan(0);
      expect(last!.w.opps.length).toBe(before);
      fireEvent.change(screen.getByLabelText("Name"),
        { target: { value: "Delta Demo" } });
      fireEvent.change(screen.getByLabelText("Value"),
        { target: { value: "2500.00" } });
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      await waitFor(() => expect(last!.w.opps.length).toBe(before + 1));
    });

  it("a read seat sees no form", async () => {
    const { container } = show("read", "en", (c) => <OppForm crm={c} />);
    await screen.findByRole("heading", { level: 1 });
    expect(container.querySelector("form")).toBeNull();
  });
});

describe("activities", () => {
  for (const seat of ["manager", "rep", "read"] as const) {
    for (const lang of ["en", "ar"] as const) {
      it(`lists for ${seat} in ${lang}`, async () => {
        const { container } = show(seat, lang, (c) => (
          <ActivityList crm={c} />));
        await screen.findByRole("heading", { level: 1 });
        const text = container.textContent ?? "";
        expect(LEAK.test(text)).toBe(false);
        if (lang === "ar") expect(text).toMatch(ARABIC);
        const add = container.querySelector("button[aria-expanded]");
        expect(add === null).toBe(seat === "read");
      });
    }
  }

  it("adds one on a record, marks it done, and reopens it", async () => {
    show("manager", "en", (c) => <ActivityList crm={c} />);
    await screen.findByRole("heading", { level: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Add an activity" }));
    fireEvent.change(screen.getByLabelText("Subject"),
      { target: { value: "Call Gamma" } });
    fireEvent.change(screen.getByLabelText("Due date (optional)"),
      { target: { value: "2026-11-01" } });
    fireEvent.change(screen.getByLabelText("Record"),
      { target: { value: mine(last!).id } });
    fireEvent.click(screen.getByRole("button", { name: "Save activity" }));
    await screen.findByText("Call Gamma");
    expect(screen.getAllByText("Overdue").length).toBeGreaterThan(0);
    const row = screen.getByText("Call Gamma").closest("tr, li, article")!;
    fireEvent.click(within(row as HTMLElement)
      .getByRole("button", { name: /Mark done/ }));
    await waitFor(() => expect(last!.w.activities.find((a) =>
      a.subject === "Call Gamma")!.doneOn).not.toBeNull());
    fireEvent.click(within(screen.getByText("Call Gamma")
      .closest("tr, li, article") as HTMLElement)
      .getByRole("button", { name: /Reopen/ }));
    await waitFor(() => expect(last!.w.activities.find((a) =>
      a.subject === "Call Gamma")!.doneOn).toBeNull());
  });
});
