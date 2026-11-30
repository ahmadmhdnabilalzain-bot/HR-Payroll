import { describe, expect, it } from "vitest";
import { AREAS } from "../../src/contracts/areas";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { registry } from "../../src/kernel/registry";
import { areasFor, mayOpen } from "../../src/nav/registry";
import {
  contractsNotes, contractsTasks, waitingFor,
} from "../../src/contracts/work";
import { reduceContracts, type ContractsAction }
  from "../../src/contracts/state";
import type { ContractFields } from "../../src/contracts/model";

const d = buildDemoData();
const HR = d.people.personas().hrId, GM = d.people.personas().gmId;
const TODAY = d.payCalendar().asOf;
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role });

const fields = (o: Partial<ContractFields> = {}): ContractFields => ({
  titleEn: "Pest control", titleAr: "", kind: "service",
  ownParty: "Zarqan Demo Bank", counterparty: "Oasis Pest Care LLC",
  ownerId: HR, startOn: "2026-10-01", endOn: "2026-11-20",
  autoRenew: false, renewalOn: "", noticeDays: 14, value: null,
  templateId: "tpl-service", clauseIds: ["term"], note: "", ...o });

const step = (s: DemoState, a: ContractsAction): DemoState =>
  reduceContracts(s, a);

describe("the demo clock", () => {
  it("is the demo's day, 27 October 2026", () => {
    expect(TODAY).toBe("2026-10-27");
  });
});

describe("the untouched demo adds nothing to Home", () => {
  it("no note and no task for any seat, so 'Waiting for a decision' stays",
    () => {
      for (const role of ["hr", "gm", "manager", "employee", "it"] as
        const) {
        const s = as(role);
        expect(contractsNotes(d, s), role).toEqual([]);
        expect(contractsTasks(d, s), role).toEqual([]);
        const w = waitingFor(d, s, d.people.personas().hrId);
        expect(w.reminders.length + w.signoffs.length).toBe(0);
      }
    });

  it("the registry's own providers return nothing for the default story",
    () => {
      const r = registry();
      const own = [...r.notes(), ...r.tasks()].filter((x) =>
        x.id === "contracts");
      expect(own.length).toBe(2);
      for (const p of own) expect(p.provide(d, as("hr"))).toEqual([]);
    });
});

describe("rows for contracts made in the demo", () => {
  const made = (): DemoState => {
    let s = as("hr");
    s = step(s, { type: "con-save", id: "", fields: fields(), by: HR,
      on: TODAY });
    return s;
  };

  it("a draft ending within the lead time reminds its owner", () => {
    const s = made();
    expect(contractsNotes(d, s)).toEqual([]);
    // only a signed-off contract has reminders
    let g = step(s, { type: "con-send", id: "con-11", reviewers: [],
      signatory: HR, by: HR, on: TODAY });
    g = step(g, { type: "con-signoff", id: "con-11", note: "", by: HR,
      on: TODAY });
    const notes = contractsNotes(d, g), tasks = contractsTasks(d, g);
    expect(notes.map((n) => n.id)).toEqual([
      `con-remind-note:con-11:notice:${HR}`,
      `con-remind-note:con-11:expiry:${HR}`]);
    expect(tasks).toHaveLength(2);
    for (const r of [...notes, ...tasks]) {
      expect(r.id).not.toContain("/");
      expect(JSON.stringify(r)).not.toMatch(/\d{3},\d{3}/);
    }
    // another person has none
    expect(contractsNotes(d, { ...g, role: "gm" })).toEqual([]);
  });

  it("a sign-off step shows for the person it waits on", () => {
    let s = made();
    s = step(s, { type: "con-send", id: "con-11", reviewers: [],
      signatory: HR, by: HR, on: TODAY });
    const rows = contractsTasks(d, s);
    expect(rows.map((t) => t.id)).toEqual([`con-sign-task:con-11:${HR}`]);
    expect(contractsNotes(d, s)).toHaveLength(1);
    expect(waitingFor(d, { ...s, role: "gm" }, GM).signoffs).toEqual([]);
  });

  it("moves with the lead time setting", () => {
    let s = made();
    s = step(s, { type: "con-send", id: "con-11", reviewers: [],
      signatory: HR, by: HR, on: TODAY });
    s = step(s, { type: "con-signoff", id: "con-11", note: "", by: HR,
      on: TODAY });
    const set = { ...s.contracts.settings, expiryLeadDays: 5,
      noticeLeadDays: 2 };
    s = step(s, { type: "con-setting", settings: set, by: HR, on: TODAY });
    expect(waitingFor(d, s, HR).reminders).toEqual([]);
  });
});

describe("areas and seats", () => {
  it("five areas, each with a heading label in both languages", () => {
    expect(AREAS.map((a) => a.id)).toEqual(["contracts.overview",
      "contracts.register", "contracts.obligations", "contracts.library",
      "contracts.setup"]);
    for (const a of AREAS) {
      expect(a.label.en.length).toBeGreaterThan(3);
      expect(/[؀-ۿ]/.test(a.label.ar)).toBe(true);
      expect(a.keywords ?? "").toMatch(/contract/i);
    }
  });

  it("HR and the General manager open all; a manager the three lists; "
    + "nobody else any", () => {
    const ids = (role: Role, readOnly = false): string[] =>
      areasFor({ role, grants: [], ...(readOnly ? { readOnly } : {}) } as
        never).map((a) => a.id).filter((x) => x.startsWith("contracts."));
    expect(ids("hr")).toHaveLength(5);
    expect(ids("gm")).toHaveLength(5);
    expect(ids("manager")).toEqual(["contracts.overview",
      "contracts.register", "contracts.obligations"]);
    expect(ids("employee")).toEqual([]);
    expect(ids("it")).toEqual([]);
    const lib = AREAS.find((a) => a.id === "contracts.library")!;
    const seat = (role: Role) => ({ role, grants: [] }) as never;
    expect(typeof lib.route).toBe("object");
    expect(mayOpen(seat("manager"), lib.route as never)).toBe(false);
    expect(mayOpen(seat("hr"), lib.route as never)).toBe(true);
    expect(mayOpen(seat("it"), lib.route as never)).toBe(false);
  });
});
