import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, useDemo } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { PartTimeView } from "../../src/parttime/PartTimeView";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";
import { tenantCompany } from "../../src/tenant/company";

useFreshStory();

/**
 * The pages, rendered: the list, the full-time week, one person's
 * previews, the probation check and its refusal, and the masks (Hide
 * amounts, the IT seat) and the refusal for other roles.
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
  const p = state.partTime;
  return <p data-testid="probe">{`${String(p.fullTimeHours)}|${
    Object.keys(p.hours).join(",")}|${String(p.probations.length)}|${
    String(state.auditAdded.length)}`}</p>;
}

function page(role: "hr" | "gm" | "it" | "manager", rest: string[],
  hide = false, extra: string[] | null = null) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide}>
            <PartTimeView rest={rest} />
            {extra !== null && <PartTimeView rest={extra} />}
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
const emps = tenantCompany().employees;
const expat = emps.find((e) => e.workerClass === "expat-full-time" &&
  e.joiningDate < "2025-01-01")!;
const withProb = emps.find((e) => e.probationEndDate !== null)!;

describe("part-time pages", () => {
  it("lists people with no hours set and no dead link", async () => {
    page("hr", []);
    expect(await screen.findByRole("heading", { level: 1,
      name: "Part-time workers" })).toBeTruthy();
    expect(screen.getByText(/Full-time week not set/)).toBeTruthy();
    const rows = document.querySelectorAll("[data-people] tbody tr");
    expect(rows.length).toBe(emps.length);
    for (const a of document.querySelectorAll("[data-people] a")) {
      expect(a.getAttribute("href")).toMatch(/^#\/parttime\/person\//);
    }
    expect(probe()).toBe("null||0|0");
  });

  it("sets the week, then one person's hours, with the preview",
    async () => {
      page("hr", ["person", emps[0]!.id]);
      await screen.findByRole("heading", { level: 1 });
      type("Contract hours a week", "20");
      click("Save the hours");
      expect(screen.getByRole("alert").textContent).toContain(
        "full-time week first");
      expect(probe()).toBe("null||0|0");
    });

  it("the week page saves, and the person page previews, explains",
    async () => {
      page("hr", [], false, ["person", emps[0]!.id]);
      await screen.findAllByText(/Full-time week not set/);
      type("Full-time week, hours", "40");
      click("Save the full-time week");
      expect(probe().startsWith("40|")).toBe(true);
      type("Contract hours a week", "20");
      click("Save the hours");
      expect(screen.getAllByText(/Preview only/).length).toBeGreaterThan(0);
      expect(document.querySelector("[data-leave]")?.textContent)
        .toContain("working days a year");
      expect(screen.queryByRole("button", { name: /apply to leave/i }))
        .toBeNull();
      click(/^Explain: Annual leave/);
      expect(within(screen.getByRole("dialog")).getByText(/as we read it/i))
        .toBeTruthy();
    });

  it("masks the gratuity under Hide amounts", async () => {
    page("hr", [], true, ["person", expat.id]);
    await screen.findAllByText(/Full-time week not set/);
    type("Full-time week, hours", "40");
    click("Save the full-time week");
    type("Contract hours a week", "20");
    click("Save the hours");
    const g = document.querySelector("[data-grat]")?.textContent ?? "";
    expect(g).toMatch(/•{3}/);
    expect(g).not.toMatch(/\d{3}/);
  });

  it("the probation check lists, refuses a second, records another " +
    "employer with a note", async () => {
    page("hr", ["probation"]);
    expect(await screen.findByRole("heading", { level: 1,
      name: "Probation check" })).toBeTruthy();
    expect(document.querySelector(`[data-person="${withProb.id}"]`))
      .not.toBeNull();
    fireEvent.change(screen.getByLabelText("Person"),
      { target: { value: withProb.id } });
    type("Start date", "2026-10-01");
    click("Record the probation");
    expect(screen.getByRole("alert").textContent).toContain("Art 9(2)");
    expect(probe().split("|")[2]).toBe("0");
    fireEvent.click(screen.getByLabelText(/Different employer/));
    click("Record the probation");
    expect(screen.getByRole("alert").textContent).toContain("note");
    type(/^Note/, "Sister company");
    click("Record the probation");
    expect(probe().split("|")[2]).toBe("1");
    expect(probe().split("|")[3]).toBe("1");
    expect(document.querySelector("[data-record]")).not.toBeNull();
    click("Void");
    type("Reason for voiding", "Entered twice");
    click("Void this record");
    expect(document.querySelector("[data-voided='yes']")).not.toBeNull();
  });

  it("refuses the IT seat and other roles with the 'not yours' page",
    async () => {
      for (const role of ["it", "manager"] as const) {
        page(role, []);
        await screen.findByRole("heading", { level: 1 });
        expect(document.querySelector("[data-people]")).toBeNull();
        expect(document.body.textContent).not.toMatch(/AED|•{3}/);
        cleanup();
      }
    });

  it("shows nothing for an unknown path or person", async () => {
    page("hr", ["person", "nobody"]);
    await screen.findByRole("heading", { level: 1 });
    expect(document.querySelector("[data-preview]")).toBeNull();
  });
});
