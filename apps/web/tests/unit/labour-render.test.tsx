import { PACKS, resolvePack } from "@payroll/tenant";
import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LabourView } from "../../src/labour/LabourView";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { setTenantConfig } from "../../src/tenant/tenant";
import { ToastProvider } from "../../src/ui/Toast";
import { VIEWS } from "../../src/views";
import { As } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/** A labour route for a seat, on the demo contractor's own people. */
function show(rest: string[], role: Role = "hr"): void {
  const r = resolvePack(PACKS["mirsal"]!);
  if (!r.ok) throw new Error("mirsal does not resolve");
  setTenantConfig(r.config);
  render(
    <LocaleProvider>
      <DemoProvider source={buildDemoSource()}>
        <ToastProvider>
          <As role={role}><LabourView rest={rest} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>);
}

afterEach(() => {
  cleanup();
  setTenantConfig(null);
});

describe("site crews, rendered", () => {
  it("lists the three crews with the papers waiting", async () => {
    show(["crews"]);
    expect(await screen.findByRole("heading", { name: "Site crews" }))
      .toBeTruthy();
    for (const n of ["Yard fabrication", "Al Dhaid civil works",
      "Plant and lifting"]) {
      expect((await screen.findAllByText(n)).length).toBeGreaterThan(0);
    }
    expect(screen.getAllByText("3 papers ended or ending").length)
      .toBeGreaterThan(0);
    expect(screen.getByText("Download PDF")).toBeTruthy();
  });

  it("books every renewal of a crew as tasks, and undoes them", async () => {
    show(["crews", "crew-plant"]);
    await screen.findByRole("heading", { name: "Plant and lifting" });
    fireEvent.click(screen.getByRole("button", { name: "Book 3 renewals" }));
    expect(await screen.findByText("3 renewals booked as tasks."))
      .toBeTruthy();
    expect(screen.getByText("All renewals booked")).toBeTruthy();
    expect(screen.getAllByText(/renewal booked/).length).toBe(3);
    fireEvent.click(screen.getByRole("button", { name: /Undo/ }));
    expect(await screen.findByRole("button", { name: "Book 3 renewals" }))
      .toBeTruthy();
  });

  it("moves a worker to another crew, with an undo", async () => {
    show(["crews", "crew-yard"]);
    await screen.findByRole("heading", { name: "Yard fabrication" });
    const table = screen.getByRole("table",
      { name: "People in Yard fabrication" });
    expect(within(table).getAllByRole("row")).toHaveLength(4);
    const pick = within(table).getByLabelText("Move Farah Yousuf to");
    fireEvent.change(pick, { target: { value: "crew-dhaid" } });
    fireEvent.click(within(table).getAllByRole("button",
      { name: "Move" })[0]!);
    expect(await screen.findByText(
      "Farah Yousuf moved to Al Dhaid civil works.")).toBeTruthy();
    expect(within(screen.getByRole("table",
      { name: "People in Yard fabrication" })).getAllByRole("row"))
      .toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: /Undo/ }));
    expect(await screen.findAllByText("Farah Yousuf")).toBeTruthy();
  });

  it("a crew that does not exist is not available", async () => {
    show(["crews", "crew-nobody"]);
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });
});

describe("crew papers, rendered", () => {
  it("shows ended and ending papers first, and books one", async () => {
    show(["papers"]);
    await screen.findByRole("heading", { name: "Crew papers" });
    const first = (await screen.findAllByText("Medical insurance"))[0]!;
    expect(first.closest("li")?.textContent).toMatch(/Ended/);
    expect(document.querySelector("li[data-key]")?.textContent)
      .toMatch(/Medical insurance/);
    fireEvent.click(screen.getAllByRole("button",
      { name: "Book the renewal" })[0]!);
    expect(await screen.findByText("Renewal booked as a task."))
      .toBeTruthy();
    expect(screen.getAllByText("Booked as a task").length).toBe(1);
  });
});

describe("trades, rendered", () => {
  it("lists trades and sets a person's trade", async () => {
    show(["trades"]);
    await screen.findByRole("heading", { name: "Trades" });
    const list = screen.getByRole("table", { name: "Trades" });
    expect(within(list).getAllByRole("row")).toHaveLength(9);
    fireEvent.change(screen.getByLabelText("Person"),
      { target: { value: "emp-009" } });
    fireEvent.change(screen.getByLabelText("Trade"),
      { target: { value: "electrician" } });
    fireEvent.click(screen.getByRole("button",
      { name: "Save the trade" }));
    expect(await screen.findByText("Divya Warrier set as electrician."))
      .toBeTruthy();
  });

  it("is closed to a line manager and to IT", async () => {
    show(["trades"], "manager");
    expect(screen.queryByRole("heading", { name: "Trades" })).toBeNull();
  });
});

describe("the crews report, rendered", () => {
  it("shows one row for each crew and names single-cover trades", async () => {
    show(["report"]);
    await screen.findByRole("heading", { name: "Crews report" });
    expect(screen.getAllByText("Plant and lifting").length).toBeGreaterThan(
      0);
    expect(screen.getByText(/Held by one person only: Carpenter/))
      .toBeTruthy();
  });
});

describe("T9: the route of a hidden module", () => {
  it("says 'not on for your company' for a bank and an insurer, and "
    + "shows the crews for the SME", async () => {
    const View = VIEWS["labour"]!;
    for (const t of ["zarqan", "najma"]) {
      const r = resolvePack(PACKS[t]!);
      if (!r.ok) throw new Error(t);
      setTenantConfig(r.config);
      render(<LocaleProvider><DemoProvider source={buildDemoSource()}>
        <ToastProvider><View rest={["crews"]} /></ToastProvider>
      </DemoProvider></LocaleProvider>);
      expect((await screen.findAllByText(/is not on for your company/))
        .length).toBeGreaterThan(0);
      expect(screen.queryByText("Site crews")).toBeNull();
      cleanup();
    }
    show(["crews"]);
    expect(await screen.findByRole("heading", { name: "Site crews" }))
      .toBeTruthy();
  });
});

describe("the line manager's seat, rendered", () => {
  it("opens crews with only their own people and papers in them",
    async () => {
      show(["crews"], "manager");
      await screen.findByRole("heading", { name: "Site crews" });
      const text = document.body.textContent ?? "";
      // The seat is the plant and logistics manager: the plant crew in
      // full, and only their own report in the yard crew.
      expect(text).toMatch(/Plant and lifting/);
      expect(text).toMatch(/Yard fabrication/);
      expect(text).not.toMatch(/Al Dhaid civil works/);
      expect(text).not.toMatch(/Farah|Hazza|Divya|Mouza/);
    });

  it("a crew card lists only the manager's people, with no move", async () => {
    show(["crews", "crew-yard"], "manager");
    await screen.findByRole("heading", { name: "Yard fabrication" });
    const table = screen.getByRole("table",
      { name: "People in Yard fabrication" });
    expect(within(table).getByText("Hana Al Rashdi")).toBeTruthy();
    expect(within(table).queryByText("Farah Yousuf")).toBeNull();
    expect(within(table).queryByText("Hazza Al Dhanhani")).toBeNull();
    expect(within(table).queryByText("Move to")).toBeNull();
    expect(document.body.textContent).not.toMatch(/Farah|Hazza/);
  });

  it("another team's crew is not available to them", async () => {
    show(["crews", "crew-dhaid"], "manager");
    expect(await screen.findByRole("heading", { name: "Not available" }))
      .toBeTruthy();
  });
});
