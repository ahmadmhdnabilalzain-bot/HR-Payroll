import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ContractsView } from "../../src/contracts/ContractsView";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { As, source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * Every Contracts page, rendered. Each has one heading and something to
 * read (no blank page) and an explain drawer button; with Hide amounts
 * on, no figure reads as an amount; the IT manager, an employee and the
 * chairman's board get the wall and no contract; a line manager reads
 * only the contracts they own.
 */
const PAGES: string[][] = [[], ["register"], ["register", "expiring-30"],
  ["register", "expiring-60"], ["register", "expiring-90"],
  ["register", "expired"], ["register", "awaiting"], ["new"],
  ["new", "tpl-lease"], ["contract", "con-s1"],
  ["contract", "con-s1", "steps"], ["contract", "con-s1", "obligations"],
  ["contract", "con-s1", "documents"], ["contract", "con-s1", "links"],
  ["contract", "con-s1", "history"], ["contract", "con-s8", "edit"],
  ["contract", "con-s6", "steps"], ["contract", "con-s8", "steps"],
  ["contract", "con-s9", "steps"], ["contract", "con-s7"],
  ["contract", "nope"], ["obligations"], ["obligations", "overdue"],
  ["obligations", "open"], ["obligations", "done"], ["library"],
  ["setup"]];

async function show(rest: string[], role: Role, hide: boolean,
  readOnly = false) {
  let r!: ReturnType<typeof render>;
  await act(async () => { r = render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} hide={hide} readOnly={readOnly}>
            <ContractsView rest={rest} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>); });
  return r;
}

vi.setConfig({ testTimeout: 120_000 });
afterEach(cleanup);

describe("Contracts pages", () => {
  for (const rest of PAGES) {
    it(`/${rest.join("/")} reads, and hides every amount`, async () => {
      const { container } = await show(rest, "hr", true);
      const h = await screen.findAllByRole("heading", { level: 1 },
        { timeout: 60_000 });
      expect(h).toHaveLength(1);
      const text = container.textContent ?? "";
      expect(text.length).toBeGreaterThan(40);
      expect(findMoney(text)).toEqual([]);
      expect(text).not.toMatch(
        /\b(ov|reg|con|form|step|ob|obs|lib|set|x)\.[a-z]+/);
    });
  }

  it("the overview has six tiles, each a link with its working", async () => {
    const { container } = await show([], "hr", false);
    await screen.findByRole("heading", { level: 1,
      name: "Contracts overview" });
    const tiles = container.querySelectorAll("ul li a[href^='#/contracts/" +
      "register'], ul li a[href='#/contracts/obligations/overdue']");
    expect(tiles.length).toBeGreaterThanOrEqual(6);
    expect(container.querySelectorAll("[data-explain-src]").length)
      .toBeGreaterThanOrEqual(7);
    expect(container.textContent).toContain("Renewal calendar");
    expect(container.textContent).toContain("not an electronic signature");
  });

  it("the register lists what the tile counts", async () => {
    const { container } = await show(["register", "expiring-30"], "hr",
      false);
    await screen.findByRole("heading", { level: 1,
      name: "Contract register" });
    expect(container.textContent).toContain("CON-0001");
    expect(container.textContent).not.toContain("CON-0003");
    expect(container.textContent).toContain("1 contracts shown.");
  });

  it("a contract page shows the sign-off wording and its sections",
    async () => {
      const { container } = await show(["contract", "con-s6", "steps"],
        "hr", false);
      await screen.findByRole("heading", { level: 1 });
      expect(container.textContent).toContain("CON-0006");
      expect(container.textContent).toContain("not an electronic " +
        "signature");
      expect(container.textContent).not.toMatch(/approv/i);
      for (const name of ["Details", "Sign-off steps", "Obligations",
        "Documents", "Links", "History"]) {
        expect(screen.getByRole("link", { name })).toBeTruthy();
      }
    });

  it("the library shows the drafting note and all twelve clauses",
    async () => {
      const { container } = await show(["library"], "gm", false);
      await screen.findByRole("heading", { level: 1,
        name: "Templates and clauses" });
      expect(container.textContent).toContain("company's own lawyer");
      expect(container.querySelectorAll("li[class*='clause']")).toHaveLength(
        12);
    });

  for (const [role, ro] of [["it", false], ["employee", false],
    ["gm", true]] as const) {
    it(`gives ${role}${ro ? " (read-only board)" : ""} the wall and no `
      + "contract", async () => {
      const { container } = await show(["contract", "con-s1"], role, false,
        ro);
      await screen.findByRole("heading", { level: 1, name: "Contracts" });
      expect(findMoney(container.textContent ?? "")).toEqual([]);
      expect(container.textContent).not.toContain("Marsa Fresh");
      expect(container.textContent).not.toContain("CON-0001");
    });
  }

  it("a line manager reads only what they own, never an employee one",
    async () => {
      const { container } = await show(["register"], "manager", false);
      await screen.findByRole("heading", { level: 1 });
      const t = container.textContent ?? "";
      expect(t).toContain("CON-0002");
      expect(t).toContain("CON-0004");
      expect(t).not.toContain("CON-0001");
      expect(t).not.toContain("CON-0007");
      expect(container.textContent).not.toContain("New contract");
      cleanup();
      const other = await show(["contract", "con-s7"], "manager", false);
      await screen.findByRole("heading", { level: 1 });
      expect(other.container.textContent).toContain("Contract not found");
      expect(other.container.textContent).not.toContain("Confidentiality");
    });

  it("the employee-related contract is visible to HR and the General "
    + "manager", async () => {
    for (const role of ["hr", "gm"] as const) {
      const { container } = await show(["contract", "con-s7"], role, false);
      await screen.findByRole("heading", { level: 1 });
      expect(container.textContent).toContain("CON-0007");
      cleanup();
    }
  });
});
