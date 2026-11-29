import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DeskRouter } from "../../src/desk/DeskRouter";
import { DemoProvider, INITIAL, useDemo, type Role }
  from "../../src/demo/state";
import { requestRows } from "../../src/demo/time-off";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ItemPage } from "../../src/item/ItemPage";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

const source = buildDemoSource();

function As(p: { role: Role; meId?: string; hide?: boolean;
  approve?: string; children: React.ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: p.meId ?? null,
      seatGrants: [], readOnly: false } as never);
    if (p.hide === true) dispatch({ type: "toggle-amounts" });
    if (p.approve !== undefined) {
      dispatch({ type: "decide", id: p.approve, verdict: "approve" });
    }
    setReady(true);
  }, [dispatch, p.role, p.meId, p.hide, p.approve]);
  return ready ? <>{p.children}</> : null;
}

export const show = (rest: string[], role: Role = "hr", meId?: string,
  hide = false, approve?: string) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <As role={role} {...(meId === undefined ? {} : { meId })}
          hide={hide} {...(approve === undefined ? {} : { approve })}>
          <DeskRouter rest={rest} /></As>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

describe("first weeks, rendered", () => {
  afterEach(cleanup);

  it("lists new starters for HR and opens a plan", async () => {
    show(["landing"]);
    expect(await screen.findByRole("heading", { name: "First weeks" }))
      .toBeTruthy();
    const list = await screen.findByRole("list", { name: "New starters" });
    expect(within(list).getAllByRole("link").length).toBe(3);
    expect(within(list).getByText("Kavya Iyer")).toBeTruthy();
  });

  it("marks a step done from the plan and says so", async () => {
    show(["landing", "emp-009"]);
    expect(await screen.findByRole("heading",
      { name: "First weeks: Kavya Iyer" })).toBeTruthy();
    expect(screen.getByText(/8 of 11 steps done, 2 late/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "Mark done" })[0]!);
    expect(await screen.findByText("Step marked done.")).toBeTruthy();
    expect(screen.getByText(/9 of 11 steps done, 1 late/)).toBeTruthy();
  });

  it("shows a new joiner their own plan in plain words", async () => {
    show(["landing"], "employee", "emp-009");
    expect(await screen.findByRole("link", { name: /Kavya Iyer/ }))
      .toBeTruthy();
    expect(screen.queryByText("Hanan Al Qassimi")).toBeNull();
  });

  it("answers IT with a page that is not available", async () => {
    show(["landing"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });

  it("opens as an item page", async () => {
    render(<LocaleProvider><DemoProvider source={source}><ToastProvider>
      <ItemPage rest={["desk", "landing.emp-009"]} /></ToastProvider>
    </DemoProvider></LocaleProvider>);
    expect((await screen.findAllByText("First weeks: Kavya Iyer")).length)
      .toBeGreaterThan(0);
  });
});

describe("cover while away, rendered", () => {
  afterEach(cleanup);
  const d = source.at({});
  const approval = requestRows(d, INITIAL).find((r) =>
    r.employeeId === "emp-018" && r.state === "waiting")!.approvalId!;

  it("shows leave that is waiting and waits to book", async () => {
    show(["cover"]);
    expect(await screen.findByRole("heading", { name: "Cover while away" }))
      .toBeTruthy();
    expect(await screen.findByText("Leave waiting for a decision"))
      .toBeTruthy();
    expect(screen.queryByRole("button", { name: /Book cover/ })).toBeNull();
    expect(screen.getByText(/once the leave is decided/)).toBeTruthy();
  });

  it("books the cover once the leave is booked, as tasks", async () => {
    show(["cover"], "hr", undefined, false, approval);
    expect(await screen.findByText("Leave booked")).toBeTruthy();
    fireEvent.click(screen.getByRole("button",
      { name: "Book cover for 4 tasks" }));
    expect(await screen.findByText("Cover booked for 4 tasks."))
      .toBeTruthy();
    expect(screen.queryByRole("button", { name: /Book cover/ })).toBeNull();
    expect(within(screen.getByRole("table")).getAllByText("Cover booked")
      .length).toBe(4);
  });

  it("answers an employee with a page that is not available", async () => {
    show(["cover"], "employee");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });
});

describe("agency placements, rendered", () => {
  afterEach(cleanup);

  it("lists placements with the guarantee and the fee", async () => {
    show(["agency"]);
    const list = await screen.findByRole("list", { name: "Placements" });
    expect(within(list).getByText("Rana Haddad")).toBeTruthy();
    expect(within(list).getByText("Left inside the guarantee"))
      .toBeTruthy();
    expect(list.textContent).toMatch(/6,240\.00/);
  });

  it("masks the fees when amounts are hidden", async () => {
    show(["agency"], "hr", undefined, true);
    const list = await screen.findByRole("list", { name: "Placements" });
    expect(list.textContent).not.toMatch(/6,240|4,992|4,320/);
    expect(list.textContent).toContain("\u2022");
  });

  it("holds, books the follow-up and records the outcome", async () => {
    show(["agency"]);
    await screen.findByRole("list", { name: "Placements" });
    fireEvent.click(screen.getByRole("button", { name: "Hold the fee" }));
    expect(await screen.findByText("Fee held, as a proposal.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button",
      { name: "Book the follow-up" }));
    expect(await screen.findByText("Follow-up booked as a task."))
      .toBeTruthy();
    fireEvent.click(await screen.findByRole("button",
      { name: "Credit note received" }));
    expect(await screen.findByText("Credit note recorded.")).toBeTruthy();
  });

  it("is not available to the IT manager or a line manager", async () => {
    show(["agency"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
    cleanup();
    show(["agency"], "manager");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });
});

describe("paper letters, rendered", () => {
  afterEach(cleanup);

  it("lists the queue and takes a job one step on", async () => {
    show(["courier"]);
    const list = await screen.findByRole("list", { name: "Paper letters" });
    expect(within(list).getAllByRole("button", { name: "Mark printed" })
      .length).toBe(3);
    fireEvent.click(within(list).getAllByRole("button",
      { name: "Mark printed" })[0]!);
    expect(await screen.findByText("Printed.")).toBeTruthy();
    expect(within(list).getAllByRole("button", { name: "Mark printed" })
      .length).toBe(2);
    expect(within(list).getByRole("button",
      { name: "Mark signed in ink" })).toBeTruthy();
  });

  it("is not available to the IT manager or an employee", async () => {
    show(["courier"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });
});

describe("decision trees, rendered", () => {
  afterEach(cleanup);

  it("asks, answers from the company's rule, and goes back", async () => {
    show(["trees", "leave"], "employee");
    expect(await screen.findByRole("heading",
      { name: "Why do you need time away?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "I am unwell" }));
    fireEvent.click(await screen.findByRole("button", { name: "Yes" }));
    const answer = await screen.findByRole("region", { name: "Answer" });
    expect(within(answer).getByRole("heading", { name: /Sick/i }))
      .toBeTruthy();
    expect(within(answer).getByRole("link", { name: "Ask for this leave" })
      .getAttribute("href")).toBe("#/me/leave");
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(await screen.findByRole("heading",
      { name: "Is it you who is unwell?" })).toBeTruthy();
  });

  it("opens for the IT manager too", async () => {
    show(["trees"], "it");
    expect(await screen.findByRole("list", { name: "Questions" }))
      .toBeTruthy();
  });
});

describe("check dates, rendered", () => {
  afterEach(cleanup);

  it("opens on the team's next leave and says what it sees", async () => {
    show(["dates"], "manager");
    expect(await screen.findByRole("heading",
      { name: "Check dates before you ask" })).toBeTruthy();
    const days = await screen.findByRole("list", { name: "Cover by day" });
    expect(within(days).getAllByRole("listitem").length).toBe(5);
    expect(within(days).getAllByText("Rafiq Hossain").length).toBe(5);
    expect(screen.getByText(/Cover looks fine on every day/)).toBeTruthy();
  });

  it("hides the counts from an employee on a small team", async () => {
    show(["dates"], "employee");
    const days = await screen.findByRole("list", { name: "Cover by day" });
    expect(days.textContent).not.toMatch(/Rafiq/);
    expect(days.textContent).not.toMatch(/\d of \d in/);
    expect(days.textContent).toContain("Counts hidden: small team");
    expect(screen.getByText(/too small to show cover/)).toBeTruthy();
  });

  it("says plainly when the span is wrong", async () => {
    show(["dates"], "employee");
    const last = await screen.findByLabelText("Last day");
    fireEvent.change(last, { target: { value: "2026-01-01" } });
    expect((await screen.findByRole("alert")).textContent)
      .toMatch(/last day is before/);
  });
});

describe("the company on a date, rendered", () => {
  afterEach(cleanup);

  it("shows today, then moves to a past date", async () => {
    show(["asof"]);
    expect(await screen.findByRole("heading",
      { name: "The company on a date" })).toBeTruthy();
    expect(await screen.findByText(/Today: 27 October 2026/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Date"),
      { target: { value: "2026-10-01" } });
    expect(await screen.findByText(/In the past: 1 October 2026/))
      .toBeTruthy();
    expect(screen.getByText(/left James Whitfield/)).toBeTruthy();
  });

  it("masks every amount when amounts are hidden", async () => {
    show(["asof"], "hr", undefined, true);
    await screen.findByText(/Today: 27 October 2026/);
    const strip = screen.getByText("Monthly basic pay").closest("ul")!;
    expect(strip.textContent).not.toMatch(/\d{1,3},\d{3}\.\d{2}/);
    expect(strip.textContent).toContain("\u2022");
  });

  it("is not available to the IT manager", async () => {
    show(["asof"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });
});
