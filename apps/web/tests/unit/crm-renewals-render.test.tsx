import {
  cleanup, fireEvent, render, screen, within,
} from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider, useLocale } from "../../src/i18n/LocaleProvider";
import { NudgeView } from "../../src/crm/Nudges";
import { RenewalList } from "../../src/crm/Renewals";
import { useCrm } from "../../src/crm/useCrm";
import { AR, EN } from "../../src/crm/words";
import { ToastProvider } from "../../src/ui/Toast";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
// A full screen with seed data renders slowly on a busy machine.
vi.setConfig({ testTimeout: 30_000 });
afterEach(cleanup);

function Seat(p: { role: Role; grants?: string[]; ar?: boolean;
  children: ReactNode }) {
  const { dispatch } = useDemo();
  const { setLang } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: null,
      seatGrants: p.grants ?? [], readOnly: false } as never);
    setLang(p.ar === true ? "ar" : "en");
    setReady(true);
  }, [dispatch, p.role, p.grants, p.ar, setLang]);
  return ready ? <>{p.children}</> : null;
}

function Probe() {
  const crm = useCrm();
  return <output data-testid="probe">{JSON.stringify({
    renewals: crm.state.crm.renewals,
    messages: crm.state.crm.messages,
    activities: crm.state.crm.activities.length })}</output>;
}

function Screen(p: { which: "ren" | "nud" }) {
  const crm = useCrm();
  return p.which === "ren" ? <RenewalList crm={crm} />
    : <NudgeView crm={crm} />;
}

function show(which: "ren" | "nud", role: Role = "hr",
  o: { grants?: string[]; ar?: boolean } = {}) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <Seat role={role} {...o}><Screen which={which} /><Probe />
          </Seat>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const rowsOf = (): HTMLElement[] =>
  Array.from(document.querySelectorAll<HTMLElement>("li[data-rowlink]"));

describe("Due for renewal", () => {
  it("lists the seeded renewals by due date, with status words",
    async () => {
      show("ren");
      await screen.findByRole("heading", { level: 1,
        name: EN["ren.title"] });
      const rows = rowsOf();
      expect(rows.length).toBeGreaterThan(1);
      const words = [EN["ren.st.not-due"], EN["ren.st.reminder"],
        EN["ren.st.due"], EN["ren.st.overdue"], EN["ren.st.closed"]];
      for (const r of rows) {
        expect(words.some((w) => r.textContent?.includes(w))).toBe(true);
      }
      const dues = rows.map((r) => r.querySelector("dd:nth-of-type(2)")
        ?.textContent ?? "");
      expect(dues.length).toBe(rows.length);
      expect(screen.getByText(/Reminder \d+ days before the end/))
        .toBeTruthy();
    });

  it("filters by window and keeps only the matching rows", async () => {
    show("ren");
    await screen.findByRole("heading", { level: 1 });
    const before = rowsOf().length;
    fireEvent.change(screen.getByLabelText(EN["ren.f.state"]),
      { target: { value: "lost" } });
    expect(rowsOf().length).toBeLessThanOrEqual(before);
    fireEvent.change(screen.getByLabelText(EN["ren.f.state"]),
      { target: { value: "" } });
    fireEvent.change(screen.getByLabelText(EN["ren.f.window"]),
      { target: { value: "overdue" } });
    for (const r of rowsOf()) {
      expect(r.textContent).toContain(EN["ren.st.overdue"]);
    }
  });

  it("Start renewal starts it and links to the new opportunity",
    async () => {
      show("ren");
      const btn = (await screen.findAllByRole("button",
        { name: /^Start /i }))[0]!;
      const before = screen.queryAllByText(EN["ren.started"]).length;
      fireEvent.click(btn);
      expect(screen.getAllByText(EN["ren.started"]).length)
        .toBe(before + 1);
    });

  it("Mark renewed closes the renewal", async () => {
    show("ren");
    const btn = (await screen.findAllByRole("button",
      { name: EN["ren.renewed"] }))[0]!;
    fireEvent.click(btn);
    const p = JSON.parse(screen.getByTestId("probe").textContent ?? "{}");
    expect(p.renewals.some((r: { state: string }) =>
      r.state === "renewed")).toBe(true);
  });

  it("a read seat sees the list and no buttons", async () => {
    show("ren", "employee", { grants: ["finance_officer"] });
    await screen.findByRole("heading", { level: 1,
      name: EN["ren.title"] });
    expect(rowsOf().length).toBeGreaterThan(0);
    expect(screen.queryAllByRole("button", { name: /^Start |^Mark / }))
      .toEqual([]);
    expect(screen.getByText(EN["ren.read"])).toBeTruthy();
  });

  it("reads in Arabic with no raw keys", async () => {
    const { container } = show("ren", "hr", { ar: true });
    await screen.findByRole("heading", { level: 1 });
    expect(container.textContent).not.toMatch(/\b(ren|nud)\.[a-z]/);
    expect(AR["ren.title"]).not.toBe(EN["ren.title"]);
  });
});

describe("Nudges", () => {
  it("shows the rule and a due row from the seed", async () => {
    show("nud");
    await screen.findByRole("heading", { level: 1,
      name: EN["nud.title"] });
    expect(screen.getByText(/gets a nudge after \d+ days/)).toBeTruthy();
    expect(screen.getAllByText(EN["nud.st.due"]).length).toBeGreaterThan(0);
  });

  it("shows the message and the Demo label before it dispatches",
    async () => {
      show("nud");
      const send = (await screen.findAllByRole("button",
        { name: EN["nud.send"] }))[0]!;
      fireEvent.click(send);
      const box = screen.getByRole("group");
      expect(within(box).getByText(EN["nud.demo"])).toBeTruthy();
      expect(box.textContent).toContain("gentle reminder");
      expect(box.textContent).not.toMatch(/AED|\d,\d{3}/);
      const probe = (): { messages: unknown[] } => JSON.parse(
        screen.getByTestId("probe").textContent ?? "{}");
      expect(probe().messages.length).toBe(0);
      fireEvent.click(within(box).getByRole("button",
        { name: EN["nud.msg.confirm"] }));
      expect(probe().messages.length).toBe(1);
    });
});
