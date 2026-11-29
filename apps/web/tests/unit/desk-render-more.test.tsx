import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { showDesk as show } from "../helpers/show";

describe("write a leave request, rendered", () => {
  afterEach(cleanup);
  const type = (text: string): void => {
    fireEvent.change(screen.getByLabelText("Your words"),
      { target: { value: text } });
  };

  it("shows what it understood and sends as the form does", async () => {
    show(["paste"], "employee");
    await screen.findByRole("heading", { name: "Write a leave request" });
    type("Annual leave 7 to 9 December");
    const got = await screen.findByRole("region",
      { name: "What I understood" });
    expect(within(got).getByText("7 December 2026")).toBeTruthy();
    expect(within(got).getByText("9 December 2026")).toBeTruthy();
    expect(within(got).getByText("Arjun Menon")).toBeTruthy();
    expect(screen.getByText(/passes the request form/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button",
      { name: "Send the request" }));
    expect(await screen.findByText("Sent to Arjun Menon")).toBeTruthy();
  });

  it("holds Send and says why in the form's own words", async () => {
    show(["paste"], "employee");
    await screen.findByRole("heading", { name: "Write a leave request" });
    type("Annual leave 9 to 7 December");
    expect((await screen.findByRole("alert")).textContent)
      .toMatch(/last day is before the first day/);
    expect((screen.getByRole("button", { name: "Send the request" }) as
      HTMLButtonElement).disabled).toBe(true);
    type("Sick leave 2 to 9 November");
    expect((await screen.findByRole("alert")).textContent)
      .toMatch(/Add the file first|needs a file/);
  });

  it("is open to the IT manager", async () => {
    show(["paste"], "it");
    expect(await screen.findByRole("heading",
      { name: "Write a leave request" })).toBeTruthy();
  });
});

describe("where do I go, rendered", () => {
  afterEach(cleanup);

  it("points to a screen the seat can open, and says when none fits",
    async () => {
      show(["concierge"], "employee");
      fireEvent.change(await screen.findByLabelText("What do you want " +
        "to do?"), { target: { value: "where is my payslip" } });
      const list = await screen.findByRole("list",
        { name: "Places that fit" });
      expect(within(list).getAllByRole("link").length).toBeGreaterThan(0);
      fireEvent.change(screen.getByLabelText("What do you want to do?"),
        { target: { value: "purple elephants" } });
      expect(await screen.findByText(/No screen fits those words/))
        .toBeTruthy();
    });
});

describe("a staff table, rendered", () => {
  afterEach(cleanup);

  it("shows the filters used and the table", async () => {
    show(["table"]);
    fireEvent.change(await screen.findByLabelText("Which people?"),
      { target: { value: "Everyone in Operations" } });
    const f = await screen.findByRole("region", { name: "Filters used" });
    expect(within(f).getByText("Department: Operations")).toBeTruthy();
    const table = screen.getByRole("table", { name: "Staff table" });
    expect(within(table).getByRole("link", { name: "Rafiq Hossain" })
      .getAttribute("href")).toBe("#/people/emp-018");
    expect(table.textContent).not.toMatch(/AED|\d,\d{3}\.\d{2}/);
  });

  it("is not available to the IT manager", async () => {
    show(["table"], "it");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });
});
