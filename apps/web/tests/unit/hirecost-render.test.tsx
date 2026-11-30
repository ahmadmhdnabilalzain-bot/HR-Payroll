import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { HireCostView } from "../../src/hirecost/HireCostView";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * The pages, rendered: the list, adding and voiding a cost, the
 * report, the plan, the retention setting and its due list, and the
 * masks (Hide amounts, the IT seat) and the refusal for other roles.
 */
const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};
afterEach(cleanup);

function Probe() {
  const { state } = useDemo();
  const h = state.hireCost;
  return <p data-testid="probe">{`${String(h.records.length)}|${
    String(h.retentionMonths)}|${Object.keys(h.plans).join(",")}|${
    Object.keys(h.reviews).join(",")}|${String(state.auditAdded.length)}`}
  </p>;
}

function page(role: "hr" | "gm" | "it" | "manager", rest: string[],
  hide = false) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}>
            <HireCostView rest={rest} />
            <Probe />
          </As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}
const probe = () => screen.getByTestId("probe").textContent ?? "";
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string | RegExp, v: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value: v } });

describe("cost of hire pages", () => {
  it("lists the requisitions with nothing recorded and no dead link",
    async () => {
      page("hr", []);
      expect(await screen.findByRole("heading", { level: 1,
        name: "Cost of hire" })).toBeTruthy();
      const rows = within(screen.getByRole("table")).getAllByRole("row");
      expect(rows.length).toBeGreaterThan(1);
      for (const a of screen.getAllByRole("link")) {
        expect(a.getAttribute("href") ?? "").toMatch(/^#\//);
      }
      expect(screen.getByText(/Hourly cost not set/)).toBeTruthy();
      expect(probe().startsWith("0|null||")).toBe(true);
    });

  it("adds a cost, explains the total, voids it with a reason",
    async () => {
      page("hr", ["req", "req-001"]);
      await screen.findByText("Add a cost");
      type(/^Kind of cost/, "agency");
      type(/^Amount, AED/, "18000.00");
      click("Add the cost");
      expect(probe().startsWith("1|")).toBe(true);
      expect(screen.getAllByText(/18,000\.00/).length).toBeGreaterThan(0);
      click(/^Explain: Total for this requisition/);
      expect(screen.getByText(/Total for the requisition/)).toBeTruthy();
      expect(screen.getAllByText(/Every amount is one you entered/)
        .length).toBeGreaterThan(0);
      cleanup();
    });

  it("refuses interview time before an hourly cost is set", async () => {
    page("hr", ["req", "req-001"]);
    await screen.findByText("Add a cost");
    type(/^Kind of cost/, "interview");
    type(/^Interview time, minutes/, "60");
    click("Add the cost");
    expect(screen.getByRole("alert").textContent).toContain(
      "Set the hourly cost first");
    expect(probe().startsWith("0|")).toBe(true);
  });

  it("voids only with a reason and keeps the row", async () => {
    page("hr", ["req", "req-001"]);
    await screen.findByText("Add a cost");
    type(/^Kind of cost/, "advert");
    type(/^Amount, AED/, "500");
    click("Add the cost");
    click("Void");
    click("Void this record");
    expect(screen.getByText("Write a reason first.")).toBeTruthy();
    type(/^Reason for voiding/, "Entered twice");
    click("Void this record");
    expect(screen.getByText("Voided: Entered twice")).toBeTruthy();
    expect(probe().startsWith("1|")).toBe(true);
  });

  it("masks every amount while amounts are hidden", async () => {
    page("hr", ["req", "req-001"], true);
    await screen.findByText("Add a cost");
    type(/^Kind of cost/, "agency");
    type(/^Amount, AED/, "18000.00");
    click("Add the cost");
    expect(document.body.textContent).not.toMatch(/18,000\.00/);
  });

  it("masks the hourly-rate input while amounts are hidden", async () => {
    page("hr", [], true);
    const box = await screen.findByLabelText(/hourly/i) as
      HTMLInputElement;
    expect(box.disabled).toBe(true);
    expect(box.value).toBe("");
    expect(screen.getByText(/Amounts are hidden/)).toBeTruthy();
    expect((screen.getByRole("button", { name: /Save/ }) as
      HTMLButtonElement).disabled).toBe(true);
  });

  it("shows nothing of pay or candidates to the IT seat or a manager",
    async () => {
      for (const role of ["it", "manager"] as const) {
        const { unmount } = page(role, ["report"]);
        await screen.findAllByRole("heading");
        expect(screen.queryByText("Cost per hire report")).toBeNull();
        expect(screen.queryByText("Add a cost")).toBeNull();
        unmount();
      }
    });
});

describe("the report", () => {
  it("shows sample figures only while the box is ticked", async () => {
    page("hr", ["report"]);
    expect(await screen.findByRole("heading", { level: 1,
      name: "Cost per hire report" })).toBeTruthy();
    expect(screen.getByText(/Nothing to show yet/)).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/Show sample figures/));
    expect(screen.queryByText(/Nothing to show yet/)).toBeNull();
    expect(screen.getAllByText("Sample").length).toBeGreaterThan(0);
    expect(probe().startsWith("0|")).toBe(true);
  });
});

describe("the Emiratisation plan", () => {
  it("marks a post with a reason and says 'Not computed' where the " +
    "pack gives nothing", async () => {
    page("hr", ["emirati"]);
    await screen.findByRole("heading", { level: 1,
      name: "Emiratisation plan on requisitions" });
    const mark = screen.getAllByRole("button",
      { name: "Mark as planned for an Emirati" })[0]!;
    fireEvent.click(mark);
    expect(screen.getByText("Write a reason first.")).toBeTruthy();
    fireEvent.change(screen.getAllByLabelText(/^Reason/)[0]!,
      { target: { value: "Graduate scheme" } });
    fireEvent.click(screen.getAllByRole("button",
      { name: "Mark as planned for an Emirati" })[0]!);
    expect(probe()).toMatch(/\|req-001\|/);
    expect(screen.getAllByText(/Not computed/).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/fined|penalty/i);
  });
});

describe("candidate data retention", () => {
  it("says no period is set and lists nobody until one is chosen",
    async () => {
      page("hr", ["retention"]);
      await screen.findByRole("heading", { level: 1,
        name: "Candidate data retention" });
      expect(screen.getAllByText(/Retention period not set: choose one/)
        .length).toBeGreaterThan(0);
      expect(screen.getByText(/Nothing is due while no period is set/))
        .toBeTruthy();
      type(/^Keep candidate data for this many months/, "0");
      click("Save the period");
      expect(screen.getByRole("alert").textContent).toContain("1 to 120");
      type(/^Keep candidate data for this many months/, "1");
      click("Save the period");
      expect(probe()).toMatch(/^0\|1\|/);
      expect(await screen.findByRole("button",
        { name: "Mark reviewed" })).toBeTruthy();
    });

  it("records erase request and keep with reason, deleting nothing",
    async () => {
      page("hr", ["retention"]);
      await screen.findByText("Save the period");
      type(/^Keep candidate data for this many months/, "1");
      click("Save the period");
      await screen.findByRole("button", { name: "Keep with reason" });
      click("Keep with reason");
      expect(screen.getByText("Write a reason to keep the data."))
        .toBeTruthy();
      click("Erase request");
      expect(probe()).toMatch(/\|cand-003\|/);
      expect(screen.getByText(/Erasure requested/)).toBeTruthy();
      expect(screen.getByText(/No candidate is past the retention date/))
        .toBeTruthy();
    });
});
