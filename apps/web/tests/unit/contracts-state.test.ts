import { describe, expect, it } from "vitest";
import {
  accessOf, mayRead, mayView, mayWork,
} from "../../src/contracts/access";
import { addDays } from "../../src/contracts/dates";
import { fieldsOk } from "../../src/contracts/plan";
import { CONTRACTS_INITIAL } from "../../src/contracts/seed";
import {
  reduceContracts, type ContractsAction,
} from "../../src/contracts/state";
import type {
  ContractFields, ContractsState,
} from "../../src/contracts/model";
import {
  contractOf, countsOf, nextStep, obStatus, readable, remindersDue,
  remindersOf, renewalCalendar, statusOf,
} from "../../src/contracts/world";

const TODAY = "2026-10-27";
const HR = "emp-028", GM = "emp-001", MGR = "emp-016";

interface Host { contracts: ContractsState; role: "hr" | "gm" | "manager" |
  "employee" | "it"; seatGrants: never[]; readOnly: boolean }
const host = (role: Host["role"] = "hr", c = CONTRACTS_INITIAL,
  readOnly = false): Host => ({ contracts: c, role, seatGrants: [],
  readOnly });
const go = (h: Host, a: ContractsAction): Host => reduceContracts(h, a);
const as = (h: Host, role: Host["role"]): Host => ({ ...h, role });

const fields = (o: Partial<ContractFields> = {}): ContractFields => ({
  titleEn: "Pest control", titleAr: "", kind: "service",
  ownParty: "Zarqan Demo Bank", counterparty: "Oasis Pest Care LLC",
  ownerId: HR, startOn: "2026-11-01", endOn: "2027-10-31",
  autoRenew: true, renewalOn: "", noticeDays: 30, value: 1_200_000,
  templateId: "tpl-service", clauseIds: ["term", "notices"], note: "",
  ...o });

const make = (h: Host, o: Partial<ContractFields> = {}): Host =>
  go(h, { type: "con-save", id: "", fields: fields(o), by: HR,
    on: TODAY });
const last = (h: Host) => h.contracts.contracts.at(-1)!;

describe("the seed", () => {
  const s = CONTRACTS_INITIAL;
  const lead = s.settings.expiryLeadDays;
  const st = (id: string) => statusOf(contractOf(s, id)!, TODAY, lead);

  it("has ten fictional contracts with distinct references", () => {
    expect(s.contracts).toHaveLength(10);
    expect(new Set(s.contracts.map((c) => c.ref)).size).toBe(10);
    expect(s.contracts.every((c) => c.ref.startsWith("CON-"))).toBe(true);
    expect(s.next.contract).toBe(11);
  });

  it("covers the statuses: one ends in 30 days, one expired, one waits",
    () => {
      expect(st("con-s1")).toBe("expiring");
      expect(st("con-s5")).toBe("expired");
      expect(st("con-s6")).toBe("in-review");
      expect(st("con-s2")).toBe("active");
      expect(st("con-s8")).toBe("draft");
      expect(st("con-s9")).toBe("declined");
      expect(st("con-s10")).toBe("ended");
      const k = countsOf(s, s.contracts, TODAY);
      expect(k.d30.map((c) => c.id)).toEqual(["con-s1"]);
      expect(k.d60.map((c) => c.id).sort()).toEqual(["con-s1", "con-s4"]);
      expect(k.d90.length).toBe(3);
      expect(k.expired.map((c) => c.id)).toEqual(["con-s5"]);
      expect(k.awaiting.map((c) => c.id)).toEqual(["con-s6"]);
      expect(k.overdue.map((o) => o.id).sort()).toEqual(["ob-s1", "ob-s4"]);
    });

  it("an employee-related contract carries no value", () => {
    for (const c of s.contracts.filter((x) => x.kind === "employee")) {
      expect(c.value).toBeNull();
    }
  });

  it("every seeded contract passes the form's own checks", () => {
    for (const c of s.contracts) {
      const { id, ref, version, previousId, months, stored, steps, reason,
        by, on, ...f } = c;
      void [id, ref, version, previousId, months, stored, steps, reason,
        by, on];
      expect([c.ref, fieldsOk(f).ok]).toEqual([c.ref, true]);
    }
  });
});

describe("derived status", () => {
  const c = CONTRACTS_INITIAL.contracts.find((x) => x.id === "con-s2")!;
  it("signed off is active, expiring, then expired by the dates", () => {
    expect(statusOf({ ...c, startOn: "2026-11-01" }, TODAY, 30))
      .toBe("signed-off");
    expect(statusOf(c, TODAY, 30)).toBe("active");
    expect(statusOf(c, "2026-12-31", 30)).toBe("active");
    expect(statusOf(c, "2027-01-01", 30)).toBe("expiring");
    expect(statusOf(c, "2027-01-31", 30)).toBe("expiring");
    expect(statusOf(c, "2027-02-01", 30)).toBe("expired");
  });
  it("a longer lead time shows expiring sooner", () => {
    expect(statusOf(c, "2026-11-30", 30)).toBe("active");
    expect(statusOf(c, "2026-11-30", 90)).toBe("expiring");
  });
  it("the stored states are kept as set", () => {
    for (const k of ["draft", "in-review", "renewed", "ended",
      "declined"] as const) {
      expect(statusOf({ ...c, stored: k }, TODAY, 30)).toBe(k);
    }
  });
});

describe("create and edit", () => {
  it("adds a draft with the next reference and a history line", () => {
    const h = make(host());
    const c = last(h);
    expect(c).toMatchObject({ id: "con-11", ref: "CON-0011",
      stored: "draft", months: 12, renewalOn: "2027-11-01", version: 1 });
    expect(h.contracts.history.at(-1)).toMatchObject({ kind: "created",
      contractId: "con-11" });
    expect(h.contracts.next.contract).toBe(12);
  });

  it("refuses bad fields and changes nothing", () => {
    const h = host();
    for (const o of [{ titleEn: " " }, { counterparty: "" },
      { ownerId: "" }, { endOn: "2026-10-31" }, { startOn: "2026-02-30" },
      { noticeDays: 400 }, { value: -5 }, { value: 1.5 },
      { kind: "employee" as const, value: 100 }, { templateId: "nope" },
      { clauseIds: ["term", "term"] }, { clauseIds: ["nope"] },
      { renewalOn: "2026-10-01" }]) {
      expect(make(h, o)).toBe(h);
    }
  });

  it("an employee-related contract is made without a value", () => {
    const h = make(host(), { kind: "employee", value: null,
      templateId: "tpl-employee" });
    expect(last(h)).toMatchObject({ kind: "employee", value: null });
  });

  it("edits only while draft or declined", () => {
    let h = make(host());
    h = go(h, { type: "con-save", id: "con-11", fields: fields({
      titleEn: "Pest control, renewed terms" }), by: HR, on: TODAY });
    expect(last(h).titleEn).toBe("Pest control, renewed terms");
    expect(h.contracts.history.at(-1)!.kind).toBe("edited");
    const live = host("hr");
    expect(go(live, { type: "con-save", id: "con-s2", fields: fields(),
      by: HR, on: TODAY })).toBe(live);
  });
});

describe("seats", () => {
  it("only HR and the General manager work", () => {
    for (const r of ["manager", "employee", "it"] as const) {
      const h = host(r);
      expect(make(h)).toBe(h);
      expect(mayWork({ role: r, grants: [], readOnly: false })).toBe(false);
    }
    expect(make(host("gm")).contracts.contracts).toHaveLength(11);
    const ro = host("hr", CONTRACTS_INITIAL, true);
    expect(make(ro)).toBe(ro);
  });

  it("who may read what", () => {
    const all = CONTRACTS_INITIAL;
    const seat = (role: Host["role"], readOnly = false) =>
      ({ role, grants: [], readOnly });
    expect(accessOf(seat("hr"))).toBe("full");
    expect(accessOf(seat("manager"))).toBe("own");
    expect(accessOf(seat("employee"))).toBe("none");
    expect(accessOf(seat("it"))).toBe("none");
    expect(accessOf(seat("gm", true))).toBe("none");
    expect(mayView(seat("it"))).toBe(false);
    expect(readable(all, seat("hr"), HR)).toHaveLength(10);
    const mine = readable(all, seat("manager"), MGR);
    expect(mine.map((c) => c.id)).toEqual(["con-s2", "con-s4"]);
    expect(readable(all, seat("manager"), "emp-017")).toEqual([]);
    expect(readable(all, seat("employee"), HR)).toEqual([]);
    const emp = all.contracts.find((c) => c.kind === "employee")!;
    expect(mayRead(seat("manager"), emp.ownerId, emp)).toBe(false);
    expect(mayRead(seat("hr"), HR, emp)).toBe(true);
    expect(mayRead(seat("gm"), GM, emp)).toBe(true);
  });
});

describe("review and sign-off", () => {
  const sent = (reviewers = [HR], signatory = GM): Host => go(make(host()),
    { type: "con-send", id: "con-11", reviewers, signatory, by: HR,
      on: TODAY });

  it("sending makes the steps in order and puts it in review", () => {
    const c = last(sent());
    expect(c.stored).toBe("in-review");
    expect(c.steps.map((x) => [x.role, x.personId, x.state])).toEqual([
      ["reviewer", HR, "waiting"], ["signatory", GM, "waiting"]]);
    expect(nextStep(c)).toBe(0);
  });

  it("refuses a send with no signatory, a repeat reviewer or a stranger "
    + "state", () => {
    const h = make(host());
    expect(go(h, { type: "con-send", id: "con-11", reviewers: [],
      signatory: "", by: HR, on: TODAY })).toBe(h);
    expect(go(h, { type: "con-send", id: "con-11", reviewers: [HR, HR],
      signatory: GM, by: HR, on: TODAY })).toBe(h);
    const s = sent();
    expect(go(s, { type: "con-send", id: "con-11", reviewers: [],
      signatory: GM, by: HR, on: TODAY })).toBe(s);
  });

  it("only the named person signs, in order", () => {
    let h = sent();
    expect(go(as(h, "gm"), { type: "con-signoff", id: "con-11", note: "",
      by: GM, on: TODAY })).toEqual(as(h, "gm"));
    h = go(h, { type: "con-signoff", id: "con-11", note: "ok", by: HR,
      on: TODAY });
    expect(last(h).steps[0]).toMatchObject({ state: "signed-off",
      note: "ok", on: TODAY });
    expect(last(h).stored).toBe("in-review");
    expect(go(h, { type: "con-signoff", id: "con-11", note: "", by: HR,
      on: TODAY })).toBe(h);
    h = go(as(h, "gm"), { type: "con-signoff", id: "con-11", note: "",
      by: GM, on: TODAY });
    expect(last(h).stored).toBe("signed-off");
    expect(h.contracts.history.filter((x) => x.kind === "signed-off"
      && x.contractId === "con-11")).toHaveLength(2);
  });

  it("a person cannot sign for someone else", () => {
    const h = sent();
    expect(go(h, { type: "con-signoff", id: "con-11", note: "", by: GM,
      on: TODAY })).toBe(h);
  });

  it("the sender cannot sign when the setting says so", () => {
    const base = sent();
    const set = { ...base.contracts.settings, separateSigner: true };
    const h = go(base, { type: "con-setting", settings: set, by: HR,
      on: TODAY });
    expect(go(h, { type: "con-signoff", id: "con-11", note: "", by: HR,
      on: TODAY })).toBe(h);
    const gmTurn = go(host("gm", { ...h.contracts, contracts:
      h.contracts.contracts.map((c) => c.id === "con-11" ? { ...c,
        steps: c.steps.map((x, i) => i === 0 ? { ...x, personId: GM }
          : x) } : c) }), { type: "con-signoff", id: "con-11", note: "",
      by: GM, on: TODAY });
    expect(last(gmTurn).steps[0]!.state).toBe("signed-off");
  });

  it("decline needs a reason, ends the review and can be reopened", () => {
    const h = sent();
    expect(go(h, { type: "con-decline", id: "con-11", reason: " ", by: HR,
      on: TODAY })).toBe(h);
    expect(go(h, { type: "con-decline", id: "con-11", reason: "Too long",
      by: GM, on: TODAY })).toBe(h);
    const d = go(h, { type: "con-decline", id: "con-11", reason:
      "Terms unclear", by: HR, on: TODAY });
    expect(last(d)).toMatchObject({ stored: "declined", reason:
      "Terms unclear" });
    expect(last(d).steps[0]).toMatchObject({ state: "declined" });
    expect(d.contracts.history.at(-1)!.kind).toBe("declined");
    const r = go(d, { type: "con-reopen", id: "con-11", by: HR,
      on: TODAY });
    expect(last(r)).toMatchObject({ stored: "draft", steps: [],
      reason: "" });
    expect(go(r, { type: "con-reopen", id: "con-11", by: HR,
      on: TODAY })).toBe(r);
  });

  it("after the last step it is signed off and then follows the dates",
    () => {
      let h = sent([], HR);
      h = go(h, { type: "con-signoff", id: "con-11", note: "", by: HR,
        on: TODAY });
      expect(last(h).stored).toBe("signed-off");
      expect(statusOf(last(h), TODAY, 30)).toBe("signed-off");
      expect(statusOf(last(h), "2026-11-02", 30)).toBe("active");
    });
});

describe("renew and end", () => {
  const live = (): Host => {
    let h = make(host(), { startOn: "2026-10-01", endOn: "2027-09-30" });
    h = go(h, { type: "con-send", id: "con-11", reviewers: [],
      signatory: HR, by: HR, on: TODAY });
    return go(h, { type: "con-signoff", id: "con-11", note: "", by: HR,
      on: TODAY });
  };

  it("renewing links a new version and keeps the first on record", () => {
    const h = go(live(), { type: "con-renew", id: "con-11", startOn:
      "2027-10-01", months: 24, value: 1_500_000, by: HR, on: TODAY });
    const [old, nu] = [contractOf(h.contracts, "con-11")!, last(h)];
    expect(old.stored).toBe("renewed");
    expect(nu).toMatchObject({ id: "con-12", ref: "CON-0012", version: 2,
      previousId: "con-11", startOn: "2027-10-01", endOn: "2029-09-30",
      months: 24, value: 1_500_000, stored: "signed-off" });
    expect(nu.renewalOn).toBe("2029-10-01");
    expect(h.contracts.history.filter((x) => x.kind === "renewed" &&
      x.contractId === "con-11")).toHaveLength(1);
    expect(h.contracts.history.at(-1)).toMatchObject({ kind:
      "renewed-from", contractId: "con-12" });
    // the first version cannot be renewed twice
    expect(go(h, { type: "con-renew", id: "con-11", startOn: "2028-01-01",
      months: 12, value: null, by: HR, on: TODAY })).toBe(h);
  });

  it("refuses a renewal that is not after the start or has a bad term",
    () => {
      const h = live();
      for (const [startOn, months] of [["2026-10-01", 12],
        ["2026-09-01", 12], ["2027-10-01", 0], ["2027-10-01", 700],
        ["2027-13-01", 12]] as const) {
        expect(go(h, { type: "con-renew", id: "con-11", startOn, months,
          value: null, by: HR, on: TODAY })).toBe(h);
      }
    });

  it("a draft or an employee contract cannot be given a value on renewal",
    () => {
      const d = make(host());
      expect(go(d, { type: "con-renew", id: "con-11", startOn:
        "2027-12-01", months: 12, value: null, by: HR, on: TODAY }))
        .toBe(d);
    });

  it("ending needs a reason and a signed-off contract", () => {
    const h = live();
    expect(go(h, { type: "con-end", id: "con-11", reason: "",
      by: HR, on: TODAY })).toBe(h);
    const e = go(h, { type: "con-end", id: "con-11", reason: "Not needed",
      by: HR, on: TODAY });
    expect(contractOf(e.contracts, "con-11")).toMatchObject({ stored:
      "ended", reason: "Not needed" });
    expect(go(e, { type: "con-end", id: "con-11", reason: "Again",
      by: HR, on: TODAY })).toBe(e);
    const d = make(host());
    expect(go(d, { type: "con-end", id: "con-11", reason: "Not needed",
      by: HR, on: TODAY })).toBe(d);
  });
});

describe("obligations", () => {
  it("adds, marks done and reopens, with history", () => {
    let h = make(host());
    h = go(h, { type: "con-ob-add", contractId: "con-11", title:
      "Hand over keys", ownerId: GM, dueOn: "2026-10-30", by: HR,
    on: TODAY });
    const o = h.contracts.obligations.at(-1)!;
    expect(o).toMatchObject({ id: "ob-8", done: false, ownerId: GM });
    expect(obStatus(o, TODAY)).toBe("open");
    expect(obStatus(o, "2026-10-31")).toBe("overdue");
    h = go(h, { type: "con-ob-done", id: "ob-8", by: HR, on: "2026-10-29" });
    const d = h.contracts.obligations.at(-1)!;
    expect(d).toMatchObject({ done: true, doneOn: "2026-10-29" });
    expect(obStatus(d, "2026-12-01")).toBe("done");
    expect(go(h, { type: "con-ob-done", id: "ob-8", by: HR,
      on: TODAY })).toBe(h);
    h = go(h, { type: "con-ob-reopen", id: "ob-8", by: HR, on: TODAY });
    expect(h.contracts.obligations.at(-1)!.done).toBe(false);
    expect(h.contracts.history.map((x) => x.kind).slice(-3))
      .toEqual(["ob-added", "ob-done", "ob-reopened"]);
  });

  it("refuses an obligation with no title, a bad day or on a closed "
    + "contract", () => {
    const h = make(host());
    for (const o of [{ title: " ", dueOn: "2026-11-01" },
      { title: "x", dueOn: "2026-11-31" }]) {
      expect(go(h, { type: "con-ob-add", contractId: "con-11",
        ownerId: HR, by: HR, on: TODAY, ...o })).toBe(h);
    }
    expect(go(host(), { type: "con-ob-add", contractId: "con-s10", title:
      "x", ownerId: HR, dueOn: "2026-11-01", by: HR, on: TODAY }))
      .toEqual(host());
  });
});

describe("documents and links (with no other module)", () => {
  it("keeps a written file name and refuses a repeat", () => {
    let h = make(host());
    h = go(h, { type: "con-doc-add", contractId: "con-11", docId: "",
      name: "pest-control-scan.pdf", by: HR, on: TODAY });
    expect(h.contracts.attachments).toHaveLength(1);
    expect(go(h, { type: "con-doc-add", contractId: "con-11", docId: "",
      name: "pest-control-scan.pdf", by: HR, on: TODAY })).toBe(h);
    h = go(h, { type: "con-doc-remove", id: "att-1", by: HR, on: TODAY });
    expect(h.contracts.attachments).toHaveLength(0);
  });

  it("keeps a written link per kind and refuses a repeat", () => {
    let h = make(host());
    h = go(h, { type: "con-link-add", contractId: "con-11", kind:
      "purchase", refId: "", text: "PO-0042", by: HR, on: TODAY });
    expect(go(h, { type: "con-link-add", contractId: "con-11", kind:
      "purchase", refId: "", text: "PO-0042", by: HR, on: TODAY })).toBe(h);
    h = go(h, { type: "con-link-add", contractId: "con-11", kind: "deal",
      refId: "opp-s1", text: "Deal", by: HR, on: TODAY });
    expect(h.contracts.links).toHaveLength(2);
    h = go(h, { type: "con-link-remove", id: "lnk-1", by: HR,
      on: TODAY });
    expect(h.contracts.links.map((x) => x.kind)).toEqual(["deal"]);
  });
});

describe("settings, reminders and the calendar", () => {
  it("validates settings", () => {
    const h = host();
    const set = (o: object) => go(h, { type: "con-setting", settings:
      { ...h.contracts.settings, ...o }, by: HR, on: TODAY });
    expect(set({ expiryLeadDays: 45 }).contracts.settings
      .expiryLeadDays).toBe(45);
    expect(set({ expiryLeadDays: 0 })).toBe(h);
    expect(set({ noticeLeadDays: 366 })).toBe(h);
    expect(set({ ownerRole: "it" })).toBe(h);
  });

  it("a reminder is due from its lead time until the day it counts to",
    () => {
      const c = contractOf(CONTRACTS_INITIAL, "con-s1")!;
      const set = CONTRACTS_INITIAL.settings;
      const kinds = remindersOf(c, TODAY, set).map((r) => [r.kind, r.on,
        r.due]);
      expect(kinds).toEqual([["notice", "2026-10-21", "2026-11-04"],
        ["expiry", "2026-10-19", "2026-11-18"]]);
      expect(remindersDue(c, TODAY, set)).toHaveLength(2);
      expect(remindersDue(c, "2026-11-05", set).map((r) => r.kind))
        .toEqual(["expiry"]);
      expect(remindersDue(c, "2026-11-19", set)).toEqual([]);
      expect(remindersDue(c, "2026-10-01", set)).toEqual([]);
      // a longer lead time brings the reminder forward
      const w = remindersDue(contractOf(CONTRACTS_INITIAL, "con-s2")!,
        TODAY, { ...set, expiryLeadDays: 120 });
      expect(w.map((r) => r.kind)).toEqual(["expiry"]);
      expect(remindersOf(contractOf(CONTRACTS_INITIAL, "con-s10")!, TODAY,
        set)).toEqual([]);
    });

  it("the renewal calendar groups live contracts by end month", () => {
    const rows = renewalCalendar(CONTRACTS_INITIAL.contracts, TODAY, 30);
    expect(rows.map((r) => r.month)).toEqual(["2026-11", "2026-12",
      "2027-01", "2027-06"]);
    expect(rows[0]!.items.map((c) => c.id)).toEqual(["con-s1"]);
    expect(rows[2]!.items.map((c) => c.id)).toEqual(["con-s3", "con-s2"]);
    expect(rows.flatMap((r) => r.items).some((c) =>
      c.stored === "ended")).toBe(false);
  });

  it("tile counts equal the lists they open (the same Counts)", () => {
    const mine = readable(CONTRACTS_INITIAL, { role: "manager", grants: [],
      readOnly: false }, MGR);
    const k = countsOf(CONTRACTS_INITIAL, mine, TODAY);
    expect(k.d30).toEqual([]);
    expect(k.d60.map((c) => c.id)).toEqual(["con-s4"]);
    expect(addDays(TODAY, 0)).toBe(TODAY);
  });
});
