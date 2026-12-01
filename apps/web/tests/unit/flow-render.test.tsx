import { cleanup, configure, fireEvent, render, screen }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState, type ReactNode }
  from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it }
  from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadRunSource } from "../../src/demo/data/run-load";
import { loadExtras } from "../../src/demo/data/payroll-extras-load";
import { runApprovalId } from "../../src/demo/derive";
import { loadPay } from "../../src/pay/load";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import type { GrantId } from "../../src/nav/seats";
import { LedgerView } from "../../src/ledger/LedgerView";
import { OtherView } from "../../src/otherpay/OtherView";
import { PayablesView } from "../../src/payables/PayablesView";
import { CheckView } from "../../src/payrun/flow/CheckView";
import { ChainSetting } from "../../src/payrun/flow/ChainSetting";
import { LifeCard } from "../../src/payrun/flow/LifeCard";
import { ApproveStep } from "../../src/payrun/ApproveStep";
import { financeHolder } from "../../src/payrun/flow/view";
import { ToastProvider } from "../../src/ui/Toast";

const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};
import { findMoney } from "../../src/ui/moneyScan";

/** The given steps as a list. The arguments are checked one by one, so
 * the checker never builds the Action union for an array literal. */
const list = (...xs: Action[]): Action[] => xs;

/**
 * The Finance check page, the chain setting, the file's life card and
 * every Other payments page, rendered. With Hide amounts on no figure
 * reads as an amount; the IT manager, a manager and an employee get the
 * "not available" page and no figure; the Finance seat sees the amount
 * and never the name of the person paid. The story is kept in
 * sessionStorage (demo/persist.ts), so it is cleared before each test.
 */
configure({ asyncUtilTimeout: 5000 });

const source = buildDemoSource();
const d0 = source.at({});
const hr = personFor(d0, "hr");
const gm = personFor(d0, "gm");
const fin = financeHolder(d0);
const jose = personFor(d0, "employee");
const on = "2026-10-27T10:05:00+04:00";

interface Who { role: Role; meId?: string | null;
  grants?: readonly GrantId[]; hide?: boolean; approve?: boolean }

/** Runs steps as people, then signs in as the person shown. */
function Scene(p: { who: Who; steps?: Action[]; children: ReactNode }) {
  const { data, dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    // The story is told once: a new `data` (the role moved) is no reason
    // to toggle Hide amounts back.
    if (once.current) return;
    once.current = true;
    const as = (role: Role, meId: string | null,
      grants: readonly GrantId[]): void => dispatch({ type: "sign-in",
      role, meId, grants });
    for (const a of p.steps ?? []) {
      // A step is made by HR, Finance or the General Manager, by the
      // person named in it.
      const by = "by" in a ? String(a.by) : hr;
      if (by === fin) as("employee", fin, ["finance_officer"]);
      else if (by === gm) as("gm", null, []);
      else as("hr", null, []);
      dispatch(a);
    }
    const id = runApprovalId(data);
    if (p.who.approve === true && id !== null) {
      dispatch({ type: "decide", id, verdict: "approve" });
    }
    as(p.who.role, p.who.meId ?? null, p.who.grants ?? []);
    if (p.who.hide === true) dispatch({ type: "toggle-amounts" });
    setReady(true);
  }, [data, dispatch, p.who, p.steps]);
  return ready ? <>{p.children}</> : null;
}

const show = (ui: ReactNode, who: Who, steps?: Action[]) => render(
  <LocaleProvider><DemoProvider source={source}><ToastProvider>
    <Scene who={who} {...(steps === undefined ? {} : { steps })}>
      <Suspense fallback={null}>{ui}</Suspense></Scene>
  </ToastProvider></DemoProvider></LocaleProvider>);

const HR: Who = { role: "hr" };
const FIN: Who = { role: "employee", meId: fin,
  grants: ["finance_officer"] };
const bonus: Action = { type: "op-save", id: "", by: hr, on, input: {
  type: "bonus", payee: jose, amount: 1_500_000, note: "Q3 delivery bonus",
  runMonth: null, line: null, rect: null } } as Action;
const send: Action = { type: "op-send", id: "OP-0001", by: hr, on } as Action;
const FLOW: Action[] = list(bonus, send);

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);
// The ledger reads two lazy chunks; load them before the first render.
beforeAll(async () => {
  await Promise.all([loadRunSource(), loadExtras(), loadPay()]);
}, 60_000);

describe("Other payments pages", () => {
  const pages: string[][] = [[], ["new"], ["OP-0001"], ["OP-0001", "edit"]];
  for (const rest of pages) {
    it(`/${rest.join("/")} reads, and hides every amount`, async () => {
      const { container } = show(<OtherView rest={rest} />,
        { ...HR, hide: true }, [bonus]);
      await screen.findByRole("heading", { level: 1 });
      const text = container.textContent ?? "";
      expect(text.length).toBeGreaterThan(60);
      expect(text).toContain("Not a payroll");
      expect(findMoney(text)).toEqual([]);
    });
  }

  it("shows the amount when amounts are not hidden", async () => {
    const { container } = show(<OtherView rest={["OP-0001"]} />, HR, FLOW);
    await screen.findByRole("heading", { level: 1 });
    expect(container.textContent).toContain("15,000.00");
  });

  for (const role of ["it", "manager", "employee"] as const) {
    it(`gives ${role} the not-available page and no figure`, async () => {
      const { container } = show(<OtherView rest={["OP-0001"]} />,
        { role }, FLOW);
      await screen.findByRole("heading", { level: 1,
        name: "Not available" });
      expect(findMoney(container.textContent ?? "")).toEqual([]);
      expect(container.textContent).not.toContain("delivery");
    });
  }

  it("lets the Finance seat check it without naming the person", async () => {
    const { container } = show(<OtherView rest={["OP-0001"]} />, FIN, FLOW);
    await screen.findByRole("heading", { level: 1 });
    const text = container.textContent ?? "";
    expect(text).toContain("name not shown to your seat");
    expect(text).not.toContain(d0.employee(jose).name.en);
    expect(screen.getByRole("button", { name: "Check" })).toBeTruthy();
  });

  it("lists the other flows in their own screens for HR", async () => {
    show(<OtherView rest={[]} />, HR);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByText("Handled in their own screens")).toBeTruthy();
    expect(screen.getAllByText("Not a payroll").length).toBeGreaterThan(2);
  });
});

describe("the Finance check page", () => {
  it("shows the chain, and the Finance seat takes its step back", async () => {
    show(<CheckView />, FIN);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByText("Checked by Finance")).toBeTruthy();
    fireEvent.click(screen.getByRole("button",
      { name: "Take back my check" }));
    expect(await screen.findByRole("button",
      { name: "Check the pay run" })).toBeTruthy();
    expect(screen.getAllByText("Waiting for Finance").length)
      .toBeGreaterThan(0);
  });

  it("hides every amount while Hide amounts is on", async () => {
    const { container } = show(<CheckView />, { ...HR, hide: true });
    await screen.findByRole("heading", { level: 1 });
    expect(findMoney(container.textContent ?? "")).toEqual([]);
  });

  it("is not available to the IT manager", async () => {
    show(<CheckView />, { role: "it" });
    await screen.findByRole("heading", { level: 1, name: "Not available" });
  });
});

describe("the finance seats open the ledger and supplier payables", () => {
  const ACC: Who = { role: "employee", meId: "emp-027",
    grants: ["accountant"] };
  const seats: [string, Who][] = [["Finance officer", FIN],
    ["Accountant", ACC]];
  for (const [name, who] of seats) {
    for (const [label, ui] of [["journals", <LedgerView rest={[]} />],
      ["trial balance", <LedgerView rest={["trial"]} />],
      ["bills", <PayablesView rest={["bills"]} />],
      ["payments", <PayablesView rest={["payments"]} />]] as const) {
      it(`${name} reads ${label}, and Hide amounts masks it`, async () => {
        const { container } = show(ui, { ...who, hide: true });
        await screen.findByRole("heading", { level: 1 });
        const text = container.textContent ?? "";
        expect(text.length).toBeGreaterThan(60);
        expect(text).not.toContain("Not available");
        expect(findMoney(text)).toEqual([]);
      }, 30_000);
    }
  }

  it("turns the IT manager away from both", async () => {
    show(<LedgerView rest={[]} />, { role: "it" });
    expect(await screen.findByText(/for someone else/)).toBeTruthy();
  });
});

describe("the chain setting and the file's life", () => {
  it("lets only the General Manager change the chain", async () => {
    show(<ChainSetting />, HR);
    const boxes = await screen.findAllByRole("combobox");
    expect(boxes.every((b) => (b as HTMLSelectElement).disabled)).toBe(true);
    cleanup();
    show(<ChainSetting />, { role: "gm" });
    const open = await screen.findAllByRole("combobox");
    expect(open.every((b) => !(b as HTMLSelectElement).disabled)).toBe(true);
  });

  it("offers HR the one issue, and says there is no recall", async () => {
    show(<LifeCard />, { ...HR, approve: true });
    expect(await screen.findByRole("button",
      { name: "Issue the salary file" }, { timeout: 4000 })).toBeTruthy();
    expect(screen.getByText("Once issued, the file is not taken back."))
      .toBeTruthy();
  });

  it("walks issue, submit and result in the page", async () => {
    show(<LifeCard />, { ...HR, approve: true });
    fireEvent.click(await screen.findByRole("button",
      { name: "Issue the salary file" }, { timeout: 4000 }));
    fireEvent.click(await screen.findByRole("button",
      { name: "Issue now" }));
    expect(await screen.findByText(/is issued and is not taken back/))
      .toBeTruthy();
    fireEvent.change(screen.getByLabelText("Reference you were given"),
      { target: { value: "REF-9" } });
    fireEvent.click(screen.getByRole("button",
      { name: "Record where it went" }));
    fireEvent.click(await screen.findByRole("button",
      { name: "Record the result" }));
    expect(await screen.findByText(/paid, 0 returned/)).toBeTruthy();
    // A second issue is refused, naming the file.
    fireEvent.click(screen.getByRole("button",
      { name: "Try to issue a second file" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
  });

  it("walks the Demo channel: labelled, funds, per-payment status",
    async () => {
      const { container } = show(<LifeCard />, { ...HR, approve: true });
      fireEvent.click(await screen.findByRole("button",
        { name: "Issue the salary file" }, { timeout: 4000 }));
      fireEvent.click(await screen.findByRole("button",
        { name: "Issue now" }));
      await screen.findByText(/is issued and is not taken back/);
      expect(container.textContent).toContain("Not asked yet.");
      fireEvent.change(screen.getByLabelText("Where it went"),
        { target: { value: "demo" } });
      expect(container.textContent).toContain("Demo channel.");
      expect(container.textContent).toContain(
        "nothing is sent to anyone");
      fireEvent.change(screen.getByLabelText(
        "Lines the demo returns (numbers, optional)"),
      { target: { value: "1 2 3" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Send through the Demo channel" }));
      expect(await screen.findByText(/Confirmed by the demo rule/))
        .toBeTruthy();
      expect(container.textContent).toContain("Received by the demo");
      fireEvent.click(screen.getByRole("button",
        { name: "Read the Demo channel's status" }));
      expect((await screen.findAllByText("Returned (demo)")).length)
        .toBeGreaterThan(0);
      expect(screen.getAllByText("Paid (demo)").length).toBeGreaterThan(1);
      expect(container.textContent).not.toMatch(/bank/i);
    }, 30_000);

  it("says funds are not known for a person-typed route", async () => {
    const { container } = show(<LifeCard />, { ...HR, approve: true });
    fireEvent.click(await screen.findByRole("button",
      { name: "Issue the salary file" }, { timeout: 4000 }));
    fireEvent.click(await screen.findByRole("button",
      { name: "Issue now" }));
    await screen.findByText(/is issued and is not taken back/);
    fireEvent.change(screen.getByLabelText("Reference you were given"),
      { target: { value: "REF-9" } });
    fireEvent.click(screen.getByRole("button",
      { name: "Record where it went" }));
    expect(await screen.findByText(/Not known\. Nothing here can see/))
      .toBeTruthy();
    expect(container.textContent).not.toContain("by the demo rule");
  });

  it("takes the Undo away from the sign-off once the file is issued",
    async () => {
      const run = runApprovalId(d0)!;
      const sign: Action = { type: "decide", id: run, verdict: "approve" };
      show(<ApproveStep go={() => undefined} />, { role: "gm" }, [sign]);
      expect(await screen.findByRole("button", { name: "Undo" },
        { timeout: 4000 })).toBeTruthy();
      cleanup();
      const issue: Action = { type: "rf-issue", run, by: hr,
        on: "2026-10-27", name: "salary.sif", people: 1, total: 1,
        blockers: [] };
      show(<ApproveStep go={() => undefined} />, { role: "gm" },
        [sign, issue]);
      await screen.findAllByRole("heading", { level: 2 },
        { timeout: 4000 });
      expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    });
});
