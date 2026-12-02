import { cleanup, configure, fireEvent, render, screen, within }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState, type ReactNode }
  from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it }
  from "vitest";
import { BankChannelView } from "../../src/bankchan/BankChannelView";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadRunSource } from "../../src/demo/data/run-load";
import { loadExtras } from "../../src/demo/data/payroll-extras-load";
import { runApprovalId } from "../../src/demo/derive";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { loadPay } from "../../src/pay/load";
import { LifeCard } from "../../src/payrun/flow/LifeCard";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";

/** The given steps as a list. The arguments are checked one by one, so
 * the checker never builds the Action union for an array literal. */
const list = (...xs: Action[]): Action[] => xs;

const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

/**
 * The Bank channel page under Pay, rendered: the supplier batch sent
 * over the Demo channel in a demo layout, its result lines read and
 * matched; the salary file sent from the page after it is issued on
 * the Pay step, each employee's status, and the rectification path;
 * the layouts; IT sees no pay; Hide amounts masks every figure.
 */
configure({ asyncUtilTimeout: 5000 });

const source = buildDemoSource();
const ON = "2026-10-27T10:05:00+04:00";

interface Who { role: Role; hide?: boolean; approve?: boolean }

function Scene(p: { who: Who; steps?: Action[]; children: ReactNode }) {
  const { data, dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    dispatch({ type: "sign-in", role: "hr", meId: null, grants: [] });
    for (const a of p.steps ?? []) dispatch(a);
    const id = runApprovalId(data);
    if (p.who.approve === true && id !== null) {
      dispatch({ type: "decide", id, verdict: "approve" });
    }
    dispatch({ type: "sign-in", role: p.who.role, meId: null, grants: [] });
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

const sent: Action = { type: "bc-send", batch: "batch-s2",
  layout: "demo-b", rule: { rejectLines: [], dropLines: [], extra: true,
    fundsShort: false }, by: "x", on: ON } as Action;

beforeEach(() => sessionStorage.clear());
afterEach(cleanup);
beforeAll(async () => {
  await Promise.all([loadRunSource(), loadExtras(), loadPay()]);
}, 60_000);

describe("the Bank channel page", () => {
  it("sends a supplier batch, reads and matches its result", async () => {
    const { container } = show(<BankChannelView rest={["supplier",
      "batch-s2"]} />, { role: "hr" });
    await screen.findByRole("heading", { level: 1, name: "Bank channel" });
    expect(container.textContent).toContain("Demo channel.");
    expect(container.textContent).toContain("no institution is contacted");
    fireEvent.change(screen.getByLabelText("File layout"),
      { target: { value: "demo-c" } });
    fireEvent.change(screen.getByLabelText(
      "Lines the demo rejects (numbers, optional)"),
    { target: { value: "1" } });
    fireEvent.click(screen.getByLabelText(
      "Demo rule: add one line that was never sent"));
    fireEvent.click(screen.getByRole("button",
      { name: "Send over the Demo channel" }));
    expect(await screen.findByText(/Demo layout C \(pipe separated\)/))
      .toBeTruthy();
    expect(screen.getAllByText("Sent, waiting for the result").length)
      .toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button",
      { name: "Read the result lines" }));
    expect(await screen.findByText(/1 rejected, 0 missing, 1 unexpected/))
      .toBeTruthy();
    expect(screen.getByText("Rejected (demo)")).toBeTruthy();
    expect(screen.getByText("Unexpected line in the result")).toBeTruthy();
    expect(screen.getByText(/Code DEMO-RULE/)).toBeTruthy();
    // No full account on screen: the last four only.
    expect(container.textContent).not.toMatch(/AE\d{6}/);
    fireEvent.click(screen.getByRole("button",
      { name: "How the result is matched" }));
    expect(await screen.findByRole("dialog")).toBeTruthy();
  });

  it("lists the batch and says it is sent, after a send", async () => {
    show(<BankChannelView rest={["supplier"]} />, { role: "gm" }, [sent]);
    await screen.findByRole("heading", { level: 1 });
    expect(screen.getByText("Batch PB-0002")).toBeTruthy();
    expect(screen.getByText("Sent, result not read")).toBeTruthy();
  });

  it("shows the three demo layouts", async () => {
    show(<BankChannelView rest={["layouts"]} />, { role: "hr" });
    await screen.findByRole("heading", { level: 1 });
    for (const n of ["Demo layout A (fixed width)",
      "Demo layout B (comma separated)", "Demo layout C (pipe separated)"]) {
      expect(screen.getByRole("heading", { name: n })).toBeTruthy();
    }
  });

  it("hides every amount while Hide amounts is on", async () => {
    const read: Action = { type: "bc-read", batch: "batch-s2", by: "x",
      on: ON } as Action;
    const { container } = show(<BankChannelView rest={["supplier",
      "batch-s2"]} />, { role: "hr", hide: true }, list(sent, read));
    await screen.findByText(/matched, 0 rejected/);
    expect(findMoney(container.textContent ?? "")).toEqual([]);
  });

  it("gives IT the standard seat refusal and no figure", async () => {
    const { container } = show(<BankChannelView rest={["supplier",
      "batch-s2"]} />, { role: "it" }, [sent]);
    await screen.findByRole("heading", { level: 1,
      name: "This page is for HR" });
    expect(findMoney(container.textContent ?? "")).toEqual([]);
    expect(container.textContent).not.toContain("PB-0002");
  });

  it("sends the issued salary file, and each employee's status shows",
    async () => {
      const { container } = show(<><LifeCard />
        <BankChannelView rest={[]} /></>, { role: "hr", approve: true });
      expect(await screen.findByText(/The salary file is not issued yet/))
        .toBeTruthy();
      fireEvent.click(await screen.findByRole("button",
        { name: "Issue the salary file" }, { timeout: 4000 }));
      fireEvent.click(await screen.findByRole("button",
        { name: "Issue now" }));
      await screen.findByText(/is issued and is not taken back/);
      const page = screen.getByRole("heading", { level: 1,
        name: "Bank channel" })
        .closest("[data-d=head]")!.parentElement!;
      const q = within(page);
      fireEvent.change(q.getByLabelText(
        "Lines the demo rejects (numbers, optional)"),
      { target: { value: "5" } });
      fireEvent.change(q.getByLabelText(
        "Lines the demo leaves out of its result (optional)"),
      { target: { value: "3" } });
      fireEvent.click(q.getByRole("button",
        { name: "Send over the Demo channel" }));
      expect(await q.findByText(/Sent over the Demo channel in Demo layout A/))
        .toBeTruthy();
      // The Pay step reads the same send.
      expect(container.textContent).toContain("Received by the demo");
      fireEvent.click(q.getByRole("button",
        { name: "Read the result lines" }));
      expect(await q.findByText(/1 rejected, 1 missing, 0 unexpected/))
        .toBeTruthy();
      expect(q.getByText("Missing from the result")).toBeTruthy();
      expect(q.getAllByText("Matched (demo)").length).toBeGreaterThan(5);
      // Both lines go to the rectification path, on the page and the
      // Pay step.
      expect(q.getByText(/2 employee lines need a rectification/))
        .toBeTruthy();
      expect(screen.getAllByText("Status of each employee (Demo channel)")
        .length).toBe(2);
    }, 30_000);
});
