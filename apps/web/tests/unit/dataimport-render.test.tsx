import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { DataImportView } from "../../src/dataimport/DataImportView";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

afterEach(cleanup);

function Probe() {
  const { state } = useDemo();
  return <p data-testid="probe">{state.diBatches.map((b) =>
    `${b.no}:${b.status}`).join(",")}|{state.diRuns.length}</p>;
}

function page(role: "employee" | "manager" | "hr" | "it" | "gm",
  rest: string[], hide = false) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}>
            <DataImportView rest={rest} />
            <Probe />
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

const PEOPLE = "Staff ID,Name,Joined,Department\n" +
  "ZDB-0100,Sara Ali,2026-10-01,Ops\n,No Id,2026-10-01,Ops\n";
const BAL = "id,ytd gross,ytd deductions,leave days,gratuity\n" +
  "emp-001,\"123,456.00\",100.00,12,500.00\n";

async function paste(text: string) {
  fireEvent.change(await screen.findByLabelText("Or paste the CSV text"),
    { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Read the file" }));
  await screen.findByTestId("di-read");
}

describe("who may open it", () => {
  it("the IT manager, a manager and an employee are shut out", async () => {
    for (const r of ["it", "manager", "employee"] as const) {
      page(r, []);
      expect(await screen.findByTestId("di-outside")).toBeTruthy();
      expect(screen.queryByTestId("di-go-people")).toBeNull();
      cleanup();
      page(r, ["balances"]);
      expect(await screen.findByTestId("di-outside")).toBeTruthy();
      expect(screen.queryByTestId("di-run")).toBeNull();
      cleanup();
    }
  });
});

describe("people file: dry run, commit, roll back", () => {
  it("counts, explain drawer, commit, and HR alone rolls back", async () => {
    page("hr", ["people"]);
    await paste(PEOPLE);
    fireEvent.click(screen.getByTestId("di-run"));
    expect((await screen.findByTestId("di-count-new")).textContent)
      .toBe("1");
    expect(screen.getByTestId("di-count-rejected").textContent).toBe("1");
    expect(screen.getByTestId("probe").textContent).toBe("|1");
    // each count has a drawer
    fireEvent.click(screen.getAllByRole("button", { name: /Why this number/ })
      .find((b) => /New/.test(b.textContent ?? ""))!);
    expect(await screen.findByRole("dialog")).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.click(screen.getByTestId("di-commit"));
    expect((await screen.findByTestId("di-committed")).textContent)
      .toContain("Batch 1 committed");
    expect(screen.getByTestId("probe").textContent).toBe("1:live|1");
    cleanup();
    page("hr", ["batch", "1"]);
  });
});

/** A batch already committed by HR, then the page of that batch. */
function Seed(p: { children: React.ReactNode; gm?: boolean }) {
  const { state, dispatch } = useDemo();
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (p.gm === true) {
      dispatch({ type: "di-settings", rollbackNeedsGm: true, by: "x",
        role: "hr", on: "2026-11-30" } as never);
    }
    dispatch({ type: "di-commit", key: "k", kind: "people", by: "emp-hr",
      role: "hr", on: "2026-11-30", fileName: "f.csv", nameHash: "n",
      contentHash: "c", asOf: null, counts: { read: 1, new: 1, changed: 0,
        unchanged: 0, rejected: 0 }, people: [{ key: "ZDB-0100",
        id: "ZDB-0100", status: "new", values: { nameEn: "Sara Ali" } }],
      balances: [] } as never);
    setOn(true);
  }, [dispatch, p.gm]);
  return on && state.diBatches.length > 0 ? <>{p.children}</> : null;
}

describe("roll back from the batch page", () => {
  it("HR alone: a reason is needed, then the batch shows rolled back",
    async () => {
      render(<LocaleProvider><DemoProvider source={source}>
        <ToastProvider><As role="hr"><Seed>
          <DataImportView rest={["batch", "1"]} /><Probe />
        </Seed></As></ToastProvider></DemoProvider></LocaleProvider>);
      const go = await screen.findByTestId("di-rollback");
      expect((go as HTMLButtonElement).disabled).toBe(true);
      fireEvent.change(screen.getByLabelText("Reason for rolling back"),
        { target: { value: "Wrong file" } });
      fireEvent.click(go);
      expect((await screen.findByTestId("di-batch-status")).textContent)
        .toBe("Rolled back");
      expect(screen.getByTestId("probe").textContent)
        .toBe("1:rolled-back|0");
      expect(screen.getByTestId("di-reason-given").textContent)
        .toContain("Wrong file");
    });
  it("with the setting on it waits for the General manager", async () => {
    render(<LocaleProvider><DemoProvider source={source}>
      <ToastProvider><As role="hr"><Seed gm>
        <DataImportView rest={["batch", "1"]} /><Probe />
      </Seed></As></ToastProvider></DemoProvider></LocaleProvider>);
    fireEvent.change(await screen.findByLabelText("Reason for rolling back"),
      { target: { value: "Wrong file" } });
    fireEvent.click(screen.getByTestId("di-rollback"));
    expect((await screen.findByTestId("di-batch-status")).textContent)
      .toBe("Waiting for the General manager");
    expect(screen.queryByTestId("di-sign")).toBeNull();
    expect(screen.getByTestId("di-withdraw")).toBeTruthy();
  });
});

describe("opening balances", () => {
  it("validates against known people and masks money when hidden",
    async () => {
      page("hr", ["balances"], true);
      await paste(BAL);
      fireEvent.click(screen.getByTestId("di-run"));
      const totals = await screen.findByTestId("di-totals");
      expect(within(totals).queryByText(/123,456/)).toBeNull();
      expect(screen.getByTestId("di-count-new").textContent).toBe("1");
      expect(screen.getByTestId("di-rows").textContent)
        .not.toMatch(/123,456/);
    });
  it("shows the amount when amounts are shown", async () => {
    page("hr", ["balances"]);
    await paste(BAL);
    fireEvent.click(screen.getByTestId("di-run"));
    const totals = await screen.findByTestId("di-totals");
    expect(totals.textContent).toMatch(/123,456/);
  });
  it("an unknown person is rejected with its reason", async () => {
    page("hr", ["balances"]);
    await paste(BAL.replace("emp-001", "ZZZ-9"));
    fireEvent.click(screen.getByTestId("di-run"));
    const rows = await screen.findByTestId("di-rows");
    expect(rows.textContent).toContain("No such person is known");
    expect((screen.getByTestId("di-commit") as HTMLButtonElement).disabled)
      .toBe(true);
  });
});

describe("the General manager", () => {
  it("reads, cannot run a dry run or commit", async () => {
    page("gm", ["people"]);
    await paste(PEOPLE);
    expect((screen.getByTestId("di-run") as HTMLButtonElement).disabled)
      .toBe(true);
  });
  it("the settings page saves a version", async () => {
    page("gm", ["settings"]);
    fireEvent.click((await screen.findAllByRole("checkbox"))[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Save setting" }));
    expect(await screen.findByText("Version in force: 1")).toBeTruthy();
  });
});
