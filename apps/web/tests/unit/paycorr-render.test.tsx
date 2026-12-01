import { cleanup, configure, fireEvent, render, screen }
  from "@testing-library/react";
import { Suspense, useEffect, useRef, useState, type ReactNode }
  from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it }
  from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadRunSource } from "../../src/demo/data/run-load";
import { runApprovalId } from "../../src/demo/derive";
import { DemoProvider, useDemo, type Action, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import type { GrantId } from "../../src/nav/seats";
import { CorrView } from "../../src/payrun/corr/CorrView";
import type { PayCorrAction } from "../../src/payrun/corr/state";
import { financeHolder } from "../../src/payrun/flow/view";
import { findMoney } from "../../src/ui/moneyScan";
import { ToastProvider } from "../../src/ui/Toast";

/** The given steps as a list. The arguments are checked one by one, so
 * the checker never builds the Action union for an array literal. */
const list = (...xs: Action[]): Action[] => xs;

/**
 * The corrections screens, rendered: the list, the form and a
 * correction's page, with the chain, the no-recall wording, the code
 * step and the effects. Hide amounts masks every figure; IT and the
 * employee get the not-available page. The story is kept in
 * sessionStorage, so it is cleared before each test.
 */
configure({ asyncUtilTimeout: 5000 });

const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

const source = buildDemoSource();
const d0 = source.at({});
const run = runApprovalId(d0)!;
const hr = personFor(d0, "hr");
const gm = personFor(d0, "gm");
const fin = financeHolder(d0);
const known = d0.employees().map((e) => e.id);
const on = "2026-10-27T10:05:00+04:00";

interface Who { role: Role; meId?: string | null;
  grants?: readonly GrantId[]; hide?: boolean; approve?: boolean }

function Scene(p: { who: Who; steps?: Action[]; children: ReactNode }) {
  const { data, dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    const as = (role: Role, meId: string | null,
      grants: readonly GrantId[]): void => dispatch({ type: "sign-in",
      role, meId, grants });
    for (const a of p.steps ?? []) {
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

const HR: Who = { role: "hr", approve: true };
const FIN: Who = { role: "employee", meId: fin,
  grants: ["finance_officer"], approve: true };
const GM: Who = { role: "gm", approve: true };

const make = (over: Partial<Extract<PayCorrAction, { type: "pc-create" }>>
  = {}): Action => ({ type: "pc-create", run, chain: "hr-finance-gm",
  by: hr, on, reason: "Overtime at the wrong rate", signedOff: true,
  fileOut: false, known, lines: [{ employee: known[0]!, kind: "overtime",
    dir: "owed-to-person", fils: 12000, onFile: false, note: "" }],
  ...over }) as Action;
const sign = (id: string, by: string, code = false): Action =>
  ({ type: "pc-sign", id, by, on, code, signedOff: true,
    fileOut: false }) as Action;

beforeEach(() => {
  sessionStorage.clear();
  location.hash = "";
});
afterEach(cleanup);
beforeAll(async () => {
  await loadRunSource();
}, 60_000);

describe("the corrections list", () => {
  it("says no recall, offers the form and the account entry", async () => {
    show(<CorrView rest={["run-corrections"]} />, HR);
    await screen.findByRole("heading", { level: 1,
      name: "Corrections to this pay run" });
    expect(screen.getByTestId("no-recall").textContent)
      .toContain("No recall once a file exists");
    expect(screen.getByRole("link", { name: "Correct this run" }))
      .toBeTruthy();
    expect(screen.getByTestId("account-correction")).toBeTruthy();
    expect(screen.getByText("No correction has been prepared for this run."))
      .toBeTruthy();
  });

  it("waits while the run is not signed off", async () => {
    show(<CorrView rest={["run-corrections"]} />, { role: "hr" });
    await screen.findByTestId("corr-why");
    expect(screen.queryByRole("link", { name: "Correct this run" }))
      .toBeNull();
  });

  it("lists a prepared correction and hides every amount on request",
    async () => {
      const { container } = show(<CorrView rest={["run-corrections"]} />,
        { ...HR, hide: true }, [make()]);
      await screen.findByText("Overtime at the wrong rate");
      expect(findMoney(container.textContent ?? "")).toEqual([]);
    });

  for (const role of ["it", "manager", "employee"] as const) {
    it(`gives ${role} the not-available page`, async () => {
      const { container } = show(<CorrView rest={["run-corrections"]} />,
        { role }, [make()]);
      await screen.findByRole("heading", { level: 1,
        name: "Not available" });
      expect(findMoney(container.textContent ?? "")).toEqual([]);
    });
  }
});

describe("the correction form", () => {
  it("adds a line, takes a reason and prepares the correction",
    async () => {
      show(<CorrView rest={["run-corrections", "new"]} />, HR);
      await screen.findByRole("heading", { level: 1,
        name: "Correct this run" });
      fireEvent.change(screen.getByLabelText("Person"),
        { target: { value: known[0]! } });
      fireEvent.change(screen.getByLabelText(/Difference in AED/),
        { target: { value: "120" } });
      fireEvent.click(screen.getByRole("button", { name: "Add the line" }));
      expect(screen.queryByText(/No line yet/)).toBeNull();
      fireEvent.change(screen.getByLabelText(/Why the run was wrong/),
        { target: { value: "Overtime at the wrong rate" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Prepare the correction" }));
      expect(location.hash).toBe("#/pay-run/run-corrections/pcorr-1");
    });

  it("asks for a person, an amount, a line and a reason first",
    async () => {
      show(<CorrView rest={["run-corrections", "new"]} />, HR);
      await screen.findByRole("heading", { level: 1,
        name: "Correct this run" });
      fireEvent.click(screen.getByRole("button", { name: "Add the line" }));
      expect((await screen.findByTestId("corr-problem")).textContent)
        .toBe("Choose the person.");
      fireEvent.click(screen.getByRole("button",
        { name: "Prepare the correction" }));
      expect(screen.getByTestId("corr-problem").textContent)
        .toBe("Add at least one line first.");
    });

  it("refuses a file line once the file exists, with the 24az words",
    async () => {
      const issue = { type: "rf-issue", run, by: hr, on, name: "Z.sif",
        people: 2, total: 100, blockers: [] } as Action;
      // The GM signs the run off, then HR issues the file.
      const signed = { type: "decide", id: run, verdict: "approve",
        by: gm } as Action;
      show(<CorrView rest={["run-corrections", "new"]} />, HR,
        list(signed, issue));
      await screen.findByRole("heading", { level: 1,
        name: "Correct this run" });
      fireEvent.change(screen.getByLabelText("Person"),
        { target: { value: known[0]! } });
      fireEvent.change(screen.getByLabelText(/Difference in AED/),
        { target: { value: "5" } });
      fireEvent.click(screen.getByLabelText(
        /changes what the .* pays this person/));
      fireEvent.click(screen.getByRole("button", { name: "Add the line" }));
      fireEvent.change(screen.getByLabelText(/Why the run was wrong/),
        { target: { value: "Rate was wrong" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Prepare the correction" }));
      expect((await screen.findByTestId("corr-refused")).textContent)
        .toContain("The run is not recalled");
      expect(location.hash).not.toContain("pcorr-");
    });
});

describe("a correction's page", () => {
  const steps = [make()];

  it("shows the chain, the code step and the next signer", async () => {
    show(<CorrView rest={["run-corrections", "pcorr-1"]} />, FIN, steps);
    await screen.findByRole("heading", { level: 1,
      name: "Correction to the pay run" });
    expect(screen.getByText("Prepared by HR")).toBeTruthy();
    expect(screen.getAllByText("The last step needs a recent code").length)
      .toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Sign this step" }))
      .toBeTruthy();
    // The Finance seat sees totals, never one person's line.
    expect(screen.queryByText(/Overtime,/)).toBeNull();
  });

  it("signs step by step and then shows the effects with a drawer",
    async () => {
      show(<CorrView rest={["run-corrections", "pcorr-1"]} />, GM,
        list(make(), sign("pcorr-1", fin)));
      await screen.findByRole("heading", { level: 1,
        name: "Correction to the pay run" });
      expect(screen.getByText("Checked by Finance")).toBeTruthy();
      // No code yet: refused with the code text, nothing signed.
      fireEvent.click(screen.getByRole("button",
        { name: "Sign off the correction" }));
      expect((await screen.findByTestId("corr-refused")).textContent)
        .toContain("six digits");
      fireEvent.change(screen.getByLabelText("Recent code (six digits)"),
        { target: { value: "123456" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Sign off the correction" }));
      expect(await screen.findByTestId("effect-rectification"))
        .toBeTruthy();
      expect(screen.getAllByText("Signed off").length).toBeGreaterThan(0);
      expect(screen.getByText("Rectification payment, pending", {
        exact: false })).toBeTruthy();
      fireEvent.click(screen.getByRole("button",
        { name: /Correction effect/ }));
      await screen.findByRole("dialog");
    });

  it("shows a deduction carried and a line on a superseding file",
    async () => {
      show(<CorrView rest={["run-corrections", "pcorr-1"]} />, GM,
        list(make({ lines: [
          { employee: known[0]!, kind: "deduction", dir: "owed-back",
            fils: 5000, onFile: false, note: "" },
          { employee: known[1]!, kind: "overtime", dir: "owed-to-person",
            fils: 700, onFile: true, note: "" }] }),
        sign("pcorr-1", fin), sign("pcorr-1", gm, true)));
      await screen.findByTestId("effect-deduction");
      expect(screen.getByTestId("effect-salary-file")).toBeTruthy();
    });

  it("a different person: the preparer is told so", async () => {
    show(<CorrView rest={["run-corrections", "pcorr-1"]} />, HR, steps);
    await screen.findByRole("heading", { level: 1,
      name: "Correction to the pay run" });
    expect(screen.getByText(/A different person signs each step/))
      .toBeTruthy();
  });

  it("voids a draft and says so", async () => {
    show(<CorrView rest={["run-corrections", "pcorr-1"]} />, HR, steps);
    fireEvent.click(await screen.findByRole("button",
      { name: "Void this draft" }));
    expect(await screen.findAllByText("Voided")).toBeTruthy();
  });

  it("hides every amount while Hide amounts is on", async () => {
    const { container } = show(<CorrView rest={["run-corrections",
      "pcorr-1"]} />, { ...GM, hide: true },
    list(make(), sign("pcorr-1", fin),
      sign("pcorr-1", gm, true)));
    await screen.findByTestId("effect-rectification");
    expect(findMoney(container.textContent ?? "")).toEqual([]);
  });
});
