import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DemoProvider, type Role } from "../../src/demo/state";
import { EngageView } from "../../src/engage/EngageView";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { As, source } from "../helpers/show";

const show = (rest: string[], role: Role = "hr", readOnly = false) =>
  render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} readOnly={readOnly}><EngageView rest={rest} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);

describe("Engagement, rendered", () => {
  afterEach(cleanup);

  it("lists the three surveys for HR, each a link", async () => {
    show([]);
    const list = await screen.findByRole("list", { name: "Surveys" });
    const links = within(list).getAllByRole("link");
    expect(links).toHaveLength(3);
    expect(links[0]!.getAttribute("href")).toMatch(/#\/engage\/survey\//);
    expect(screen.getByRole("link", { name: "New survey" })).toBeTruthy();
  });

  it("gives the General manager results to read and no builder", async () => {
    show([], "gm");
    await screen.findByRole("list", { name: "Surveys" });
    expect(screen.queryByRole("link", { name: "New survey" })).toBeNull();
    expect(screen.getAllByRole("link")
      .some((a) => /Retail new joiner/.test(a.textContent ?? ""))).toBe(false);
  });

  it("closes the survey pages to an employee", async () => {
    show(["survey", "sv-q3-engagement"], "employee");
    expect(await screen.findByRole("heading",
      { name: "Not available" })).toBeTruthy();
  });

  it("shows closed results by team, with the reason for a small one",
    async () => {
      show(["survey", "sv-q3-engagement"]);
      expect(await screen.findByRole("heading", { name: "Results" }))
        .toBeTruthy();
      expect(screen.getAllByText("Not shown: fewer than 5 answers").length)
        .toBeGreaterThan(3);
      expect(screen.getAllByText(/A team with fewer than 5 answers/).length)
        .toBeGreaterThan(0);
    });

  it("opens the working of a figure in the explain drawer", async () => {
    show(["survey", "sv-q3-engagement"]);
    await screen.findByRole("heading", { name: "Results" });
    const fig = document.querySelector("[data-explain-src]")!;
    fireEvent.click(fig);
    expect(await screen.findByRole("dialog")).toBeTruthy();
    expect(screen.getByText(/Group-size rule/)).toBeTruthy();
  });

  it("shows only a count while a survey is open", async () => {
    show(["survey", "sv-q4-wellbeing"]);
    expect(await screen.findByText(/Until then only the number/))
      .toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Results" })).toBeNull();
    expect(screen.getByRole("button", { name: "Close now" })).toBeTruthy();
  });

  it("asks before closing and then closes", async () => {
    show(["survey", "sv-q4-wellbeing"]);
    fireEvent.click(await screen.findByRole("button", { name: "Close now" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, close it" }));
    expect(await screen.findByText("Survey closed.")).toBeTruthy();
    expect(await screen.findByRole("heading", { name: "Results" }))
      .toBeTruthy();
  });

  it("lets an employee answer once from My surveys", async () => {
    show(["mine"], "employee");
    const link = await screen.findByRole("link", { name: "Answer now" });
    expect(link.getAttribute("href")).toBe("#/engage/answer/sv-q4-wellbeing");
    cleanup();
    show(["answer", "sv-q4-wellbeing"], "employee");
    fireEvent.click(await screen.findByRole("button", { name:
      "Send my answers" }));
    expect(await screen.findByText("Answer at least one question."))
      .toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "4" })[0]!);
    fireEvent.click(screen.getByRole("button", { name: "Send my answers" }));
    expect(await screen.findByText(/Your answers are in/)).toBeTruthy();
  });

  it("builds a survey: refuses an empty publish, then publishes",
    async () => {
      show(["builder"]);
      fireEvent.change(await screen.findByLabelText("Survey title"),
        { target: { value: "Tools check" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Publish survey" }));
      expect(await screen.findByText("Add at least one question."))
        .toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Add a question" }));
      fireEvent.change(screen.getByLabelText("Question 1: wording"),
        { target: { value: "Do you have what you need?" } });
      fireEvent.change(screen.getByLabelText("Question 1: kind"),
        { target: { value: "yesno" } });
      fireEvent.click(screen.getByRole("button",
        { name: "Publish survey" }));
      expect(await screen.findByText("Survey published.")).toBeTruthy();
    });

  it("refuses a minimum under five in the builder", async () => {
    show(["builder"]);
    fireEvent.change(await screen.findByLabelText("Survey title"),
      { target: { value: "X" } });
    fireEvent.change(screen.getByLabelText(/Smallest group shown/),
      { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    expect(await screen.findByText(
      "The smallest group is five answers or more.")).toBeTruthy();
  });

  it("only a draft opens in the builder", async () => {
    show(["builder", "sv-q3-engagement"]);
    expect(await screen.findByRole("heading",
      { name: "Not available" })).toBeTruthy();
  });
});

describe("Recognition, rendered", () => {
  afterEach(cleanup);

  it("shows the wall with ten posts and a filter that works", async () => {
    show(["wall"], "employee");
    const list = await screen.findByRole("list", { name: "Recognition wall" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(10);
    fireEvent.click(screen.getByRole("button", { name: "Safety" }));
    expect(within(screen.getByRole("list", { name: "Recognition wall" }))
      .getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByText(/no cash value/i)).toBeTruthy();
  });

  it("gives an employee no moderation and HR a Hide with a reason",
    async () => {
      show(["wall"], "employee");
      await screen.findByRole("list", { name: "Recognition wall" });
      expect(screen.queryByRole("button", { name: "Hide this post" }))
        .toBeNull();
      cleanup();
      show(["wall"], "hr");
      fireEvent.click((await screen.findAllByRole("button",
        { name: "Hide this post" }))[0]!);
      fireEvent.click(screen.getByRole("button", { name: "Hide it" }));
      expect(await screen.findByText(/at least 5 characters/)).toBeTruthy();
      fireEvent.change(screen.getByLabelText("Why is it being hidden?"),
        { target: { value: "Names a customer." } });
      fireEvent.click(screen.getByRole("button", { name: "Hide it" }));
      expect(await screen.findByText(/Reason: Names a customer\./))
        .toBeTruthy();
      expect(screen.getAllByRole("button", { name: "Restore this post" }))
        .toHaveLength(1);
    });

  it("refuses thanks that carry a cash value, then posts", async () => {
    show(["give"], "employee");
    fireEvent.change(await screen.findByLabelText("Who are you thanking?"),
      { target: { value: "emp-020" } });
    fireEvent.change(screen.getByLabelText("Your thanks"),
      { target: { value: "Well done, you earned a bonus of AED 500." } });
    fireEvent.click(screen.getByRole("button", { name: "Post my thanks" }));
    expect(await screen.findByText(/Recognition has no cash value: leave/))
      .toBeTruthy();
    fireEvent.change(screen.getByLabelText("Your thanks"),
      { target: { value: "Thank you for the careful handover." } });
    fireEvent.click(screen.getByRole("button", { name: "Post my thanks" }));
    expect(await screen.findByText("Your thanks are on the wall."))
      .toBeTruthy();
  });

  it("gives the read-only board no way to give or answer", async () => {
    show(["give"], "gm", true);
    expect(await screen.findByRole("heading",
      { name: "Not available" })).toBeTruthy();
  });
});
