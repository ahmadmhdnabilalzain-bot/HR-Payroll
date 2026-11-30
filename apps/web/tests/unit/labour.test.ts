import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { viewerOf, type Viewer } from "../../src/desk/ctx";
import { VIEWS } from "../../src/views";
import { resolveItem } from "../../src/item/resolve";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { labourSeed } from "../../src/labour/data";
import { crewDoc, crewsDoc, papersDoc, tradesDoc }
  from "../../src/labour/docs";
import {
  crewIdOf,
  crewsFor,
  crewsOf,
  mayOpenCrews,
  mayOpenTrades,
  tradeOf,
  tradesOf,
  warnDays,
  type Src,
} from "../../src/labour/model";
import { registry } from "../../src/kernel/registry";
import { ALL_AREAS } from "../../src/nav/areas";
import { areasFor } from "../../src/nav/registry";
import { enabled, areaOn, itemKindOn, sectionOn }
  from "../../src/tenant/modules";
import { setTenantConfig } from "../../src/tenant/tenant";

const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
const use = (id: string): void => setTenantConfig(config(id));
const start = (role: Role = "hr"): DemoState => ({ ...INITIAL, role });
const log = (s: DemoState, kind: "crew-move" | "trade-set" |
  "renewal-book", ref: string, data: Record<string, string | number> = {})
  : DemoState => reduce(s, { type: "labour-log", entry: { kind, ref,
  by: "emp-028", on: "2026-10-27", data } });
const src = (s: DemoState): Src => ({ d: buildDemoData(), s });
const me = (id: string, reports: string[] = []): Viewer => ({ role: "manager",
  me: id, readOnly: false, grants: [], reports: new Set(reports) });

afterEach(() => setTenantConfig(null));

describe("T9: labour is hidden for a bank and an insurer, shown for an SME",
  () => {
    const ids = (t: string, role: Role = "hr"): string[] => {
      use(t);
      return areasFor(role).map((a) => a.id).filter((a) =>
        a.startsWith("labour."));
    };

    it("the flag follows the sector, and a pack override wins", () => {
      for (const t of ["zarqan", "najma"]) {
        use(t);
        expect([t, enabled("labour")]).toEqual([t, false]);
      }
      use("mirsal");
      expect(enabled("labour")).toBe(true);
      const bank = config("zarqan");
      setTenantConfig({ ...bank, modules: { ...bank.modules,
        labour: { enabled: true, flags: {}, settings: {} } } });
      expect(enabled("labour")).toBe(true);
      const sme = config("mirsal");
      setTenantConfig({ ...sme, modules: { ...sme.modules,
        labour: { enabled: false, flags: {}, settings: {} } } });
      expect(enabled("labour")).toBe(false);
      expect(areasFor("hr").map((a) => a.id)).not.toContain("labour.crews");
    });

    it("navigation lists its areas for the SME only", () => {
      const own = ALL_AREAS.filter((a) => a.id.startsWith("labour."))
        .map((a) => a.id).sort();
      expect(own).toEqual(["labour.crews", "labour.papers",
        "labour.report", "labour.trades"]);
      for (const t of ["zarqan", "najma"]) expect(ids(t)).toEqual([]);
      expect(ids("mirsal").sort()).toEqual(own);
      expect(ids("mirsal", "gm").sort()).toEqual(own);
    });

    it("a line manager reaches crews and papers, nothing else", () => {
      expect(ids("mirsal", "manager").sort())
        .toEqual(["labour.crews", "labour.papers"]);
      for (const r of ["it", "employee"] as const) {
        expect(ids("mirsal", r)).toEqual([]);
      }
    });

    it("the section, the item kind and the area are off elsewhere", () => {
      for (const t of ["zarqan", "najma"]) {
        use(t);
        expect([t, sectionOn("labour"), itemKindOn("labour"),
          areaOn("labour.crews")]).toEqual([t, false, false, false]);
      }
      use("mirsal");
      expect([sectionOn("labour"), itemKindOn("labour"),
        areaOn("labour.crews")]).toEqual([true, true, true]);
    });

    it("an item page of the module is not found for a bank", () => {
      const c = (s: DemoState) => ({ d: buildDemoData(), s, time: null });
      use("zarqan");
      expect(resolveItem(c(start()), "labour", "crew.crew-yard").status)
        .toBe("missing");
      use("mirsal");
      expect(resolveItem(c(start()), "labour", "crew.crew-yard").status)
        .toBe("ok");
    });

    it("the module registers once, with its one setting", () => {
      const m = registry().modules.filter((x) => x.id === "labour");
      expect(m).toHaveLength(1);
      expect(m[0]?.sectors).toEqual(["sme"]);
      expect(m[0]?.defaults).toEqual({ sme: { warnDays: 60 } });
    });

    it("the bank has no crew data even when the module is switched on",
      () => {
        const bank = config("zarqan");
        setTenantConfig({ ...bank, modules: { ...bank.modules,
          labour: { enabled: true, flags: {}, settings: {} } } });
        buildDemoData();
        expect(labourSeed()).toEqual({ crews: [], trades: [],
          personTrades: {} });
        expect(crewsOf(src(start()))).toEqual([]);
      });
  });

describe("crews and papers (the contractor's people)", () => {
  it("lists three crews, each with a lead and its workers", () => {
    use("mirsal");
    const list = crewsOf(src(start()));
    expect(list.map((x) => [x.id, x.members.length])).toEqual([
      ["crew-yard", 3], ["crew-dhaid", 3], ["crew-plant", 3]]);
    expect(list.map((x) => x.members[0]?.lead)).toEqual([true, true, true]);
    expect(list[0]?.members.map((m) => m.name)).toEqual(["Hana Al Rashdi",
      "Farah Yousuf", "Hazza Al Dhanhani"]);
  });

  it("reads the papers ended or ending from the company's records", () => {
    use("mirsal");
    const [yard, dhaid, plant] = crewsOf(src(start()));
    expect([yard?.needing, dhaid?.needing, plant?.needing])
      .toEqual([0, 0, 3]);
    const due = plant!.members.flatMap((m) => m.papers)
      .filter((p) => p.state !== "valid");
    expect(due.map((p) => [p.personId, p.kind, p.state]).sort()).toEqual([
      ["emp-017", "Labour card", "ending"],
      ["emp-017", "Residence visa", "ending"],
      ["emp-018", "Medical insurance", "expired"]]);
    expect(plant!.toBook).toHaveLength(3);
  });

  it("the warning window is the company's setting", () => {
    use("mirsal");
    expect(warnDays()).toBe(60);
    const c = config("mirsal");
    setTenantConfig({ ...c, modules: { ...c.modules, labour: {
      enabled: true, flags: {}, settings: { warnDays: 90 } } } });
    expect(warnDays()).toBe(90);
    const total = crewsOf(src(start())).reduce((n, x) => n + x.needing, 0);
    expect(total).toBe(4);
  });

  it("a booked renewal leaves the not-booked list, and an undo returns it",
    () => {
      use("mirsal");
      const plant = (s: DemoState) => crewsOf(src(s))[2]!;
      const paper = plant(start()).toBook[0]!;
      const s = log(start(), "renewal-book", paper.id,
        { taskId: "task-new-1" });
      expect(plant(s).toBook).toHaveLength(2);
      expect(plant(s).needing).toBe(3);
      const back = reduce(s, { type: "labour-unlog", seq: 1 });
      expect(plant(back).toBook).toHaveLength(3);
    });

  it("moving a worker changes both crews; the lead stays; undo reverts",
    () => {
      use("mirsal");
      const s = log(start(), "crew-move", "emp-007", { to: "crew-dhaid" });
      expect(crewIdOf(s, "emp-007")).toBe("crew-dhaid");
      const [yard, dhaid] = crewsOf(src(s));
      expect([yard?.members.length, dhaid?.members.length]).toEqual([2, 4]);
      const lead = log(start(), "crew-move", "emp-019",
        { to: "crew-dhaid" });
      expect(crewIdOf(lead, "emp-019")).toBe("crew-yard");
      const back = reduce(s, { type: "labour-unlog", seq: 1 });
      expect(crewIdOf(back, "emp-007")).toBe("crew-yard");
    });

  it("a line manager sees only the crews their people are in", () => {
    use("mirsal");
    const c = src(start("manager"));
    const ids = (v: Viewer): string[] => crewsFor(c, v).map((x) => x.id);
    expect(ids(me("emp-003", ["emp-005", "emp-007", "emp-008"])))
      .toEqual(["crew-yard"]);
    expect(ids(me("emp-004", ["emp-006", "emp-009", "emp-010"])))
      .toEqual(["crew-dhaid"]);
    expect(ids(me("emp-040"))).toEqual([]);
  });

  it("every paper is the worker's own, and has its own id", () => {
    use("mirsal");
    const papers = crewsOf(src(start())).flatMap((x) => x.members)
      .flatMap((m) => m.papers);
    expect(papers.length).toBeGreaterThan(10);
    const ids = papers.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    // The feed also holds a sponsor's dependants under the sponsor's id:
    // emp-016 has two of some kinds there, but one paper of each own.
    const kinds = papers.filter((p) => p.personId === "emp-016")
      .map((p) => p.kind);
    expect(new Set(kinds).size).toBe(kinds.length);
  });

  it("the seat's own manager sees a crew cut to their people, never more",
    () => {
      use("mirsal");
      const s = start("manager");
      const c = src(s);
      const v = viewerOf(c.d, s);
      const seen = crewsFor(c, v);
      expect(seen.length, "the manager's crews page is not empty")
        .toBeGreaterThan(0);
      const mine = new Set([v.me, ...v.reports]);
      for (const x of seen) {
        for (const m of x.members) expect(mine.has(m.personId)).toBe(true);
        const due = x.members.flatMap((m) => m.papers)
          .filter((p) => p.state !== "valid").length;
        expect(x.needing).toBe(due);
      }
      const all = crewsOf(c);
      const hidden = all.flatMap((x) => x.members).filter((m) =>
        !mine.has(m.personId)).map((m) => m.personId);
      const shown = seen.flatMap((x) => x.members.map((m) => m.personId));
      for (const id of hidden) expect(shown).not.toContain(id);
      // The item page cuts the same way.
      const open = (id: string): string => resolveItem(
        { d: c.d, s, time: null }, "labour", `crew.${id}`).status;
      for (const x of all) {
        expect([x.id, open(x.id)]).toEqual([x.id,
          seen.some((y) => y.id === x.id) ? "ok" : "missing"]);
      }
    });

  it("the seat rules: HR, GM and managers open crews; IT and read-only "
    + "seats open nothing", () => {
    const v = (role: Role, readOnly = false): Viewer => ({ role, me: "x",
      readOnly, grants: [], reports: new Set() });
    for (const r of ["hr", "gm", "manager"] as const) {
      expect([r, mayOpenCrews(v(r))]).toEqual([r, true]);
    }
    for (const r of ["it", "employee"] as const) {
      expect([r, mayOpenCrews(v(r)), mayOpenTrades(v(r))])
        .toEqual([r, false, false]);
    }
    expect(mayOpenTrades(v("manager"))).toBe(false);
    expect(mayOpenCrews(v("gm", true))).toBe(false);
    expect(mayOpenTrades(v("hr", true))).toBe(false);
  });
});

describe("trades", () => {
  it("counts the people who hold each trade, from the seed", () => {
    use("mirsal");
    const rows = tradesOf(src(start()));
    expect(rows.map((r) => [r.trade.id, r.people.length])).toEqual([
      ["carpenter", 1], ["mason", 1], ["steel-fixer", 2], ["welder", 1],
      ["plant-operator", 1], ["rigger", 1], ["electrician", 0],
      ["plumber", 0]]);
    expect(rows[2]?.people.map((p) => p.crew)).toEqual(["Yard fabrication",
      "Yard fabrication"]);
  });

  it("setting a trade moves the person; clearing it removes them", () => {
    use("mirsal");
    const s = log(start(), "trade-set", "emp-009", { trade: "electrician" });
    expect(tradeOf(s, "emp-009")?.id).toBe("electrician");
    const rows = tradesOf(src(s));
    expect(rows.find((r) => r.trade.id === "mason")?.people).toEqual([]);
    expect(rows.find((r) => r.trade.id === "electrician")?.people
      .map((p) => p.personId)).toEqual(["emp-009"]);
    const cleared = log(s, "trade-set", "emp-009", { trade: "" });
    expect(tradeOf(cleared, "emp-009")).toBeNull();
    expect(tradeOf(reduce(s, { type: "labour-unlog", seq: 1 }), "emp-009")
      ?.id).toBe("mason");
  });
});

describe("item pages", () => {
  const open = (role: Role, id: string): string => {
    const c = { d: buildDemoData(), s: start(role), time: null };
    return resolveItem(c, "labour", id).status;
  };

  it("HR and the General manager open a crew and a trade", () => {
    use("mirsal");
    for (const r of ["hr", "gm"] as const) {
      expect([r, open(r, "crew.crew-plant"), open(r, "trade.welder")])
        .toEqual([r, "ok", "ok"]);
    }
  });

  it("IT and an employee open none; a manager opens no trade", () => {
    use("mirsal");
    for (const r of ["it", "employee"] as const) {
      expect([r, open(r, "crew.crew-plant")]).not.toEqual([r, "ok"]);
      expect([r, open(r, "trade.welder")]).not.toEqual([r, "ok"]);
    }
    expect(open("manager", "trade.welder")).not.toBe("ok");
  });

  it("a record that does not exist is missing", () => {
    use("mirsal");
    for (const id of ["crew.nobody", "trade.nobody", "crew", "x.y", ""]) {
      expect([id, open("hr", id)]).toEqual([id, "missing"]);
    }
  });

  it("the crew page says what is waiting, in plain words", () => {
    use("mirsal");
    const c = { d: buildDemoData(), s: start(), time: null };
    const f = resolveItem(c, "labour", "crew.crew-plant");
    if (f.status !== "ok") throw new Error("not found");
    expect(f.model.what).toContain("3 papers ended or ending");
    expect(f.model.state).toBe("open");
    expect(f.model.pay).toBe(false);
    expect(f.model.facts.length).toBe(3);
  });
});

describe("the audit line of a labour step", () => {
  it("names the step, never a person, a crew, a paper or a number", () => {
    use("mirsal");
    const d = buildDemoData();
    const s0 = start();
    const actor = d.people.person("emp-028")!.name.en;
    const others = d.people.people().map((p) => p.name.en)
      .filter((n) => n !== actor);
    for (const kind of ["crew-move", "trade-set", "renewal-book"] as const) {
      const entry = { kind, ref: "emp-017", by: "emp-028",
        on: "2026-10-27", data: { to: "crew-dhaid", taskId: "task-new-1",
          trade: "mason" } };
      const add = auditFor({ type: "labour-log", entry }, s0, d);
      const s1 = reduce(s0, { type: "labour-log", entry });
      const undo = auditFor({ type: "labour-unlog", seq: 1 }, s1, d);
      for (const line of [add, undo]) {
        expect(line).not.toBeNull();
        const text = `${line!.summary} ${line!.subject.label} ` +
          `${line!.subject.id} ${line!.subject.kind}`;
        for (const n of others) expect(text).not.toContain(n);
        expect(text).not.toMatch(/emp-\d|task-new|crew-|mason|AED|\d,\d{3}/);
        expect(line!.subject.id).toMatch(/^labour-\d+$/);
        expect(line!.subject.type).toBeUndefined();
        expect(line!.summary).toContain(actor);
      }
      expect(add!.action).toBe("people.labour-step");
      expect(undo!.action).toBe("people.labour-step-undone");
    }
  });
});

describe("the files", () => {
  it("each document makes CSV rows and carries no verdict or amount", () => {
    use("mirsal");
    const c = src(start());
    const crews = crewsOf(c);
    const papers = crews.flatMap((x) => x.members.flatMap((m) =>
      m.papers.map((paper) => ({ crew: x.name, name: m.name, paper }))));
    const docs = [crewsDoc(crews, "2026-10-27"),
      crewDoc(crews[2]!, "2026-10-27"), papersDoc(papers, "2026-10-27"),
      tradesDoc(tradesOf(c), "2026-10-27")];
    for (const doc of docs) {
      const csv = csvOfSheets(sheetsFor(doc, undefined));
      expect(csv.split("\n").length).toBeGreaterThan(4);
      expect(csv).not.toMatch(/lawful|compliant|legal|permitted|\bAED\b/i);
    }
    const csv = csvOfSheets(sheetsFor(docs[0]!, undefined));
    expect(csv).toContain("Farah Yousuf");
    expect(csv).toContain("Steel fixer");
    expect(csvOfSheets(sheetsFor(docs[2]!, undefined)))
      .toContain("Medical insurance");
  });
});

describe("the leak-scan route lists", () => {
  const list = (f: string): Record<string, string[]> => JSON.parse(
    readFileSync(resolve(process.cwd(), f), "utf8")) as
    Record<string, string[]>;

  it("the SME list holds the labour routes, the others hold none", () => {
    const sme = list("e2e/leak-routes.t/mirsal.json");
    const own = ["#/labour/crews", "#/labour/papers", "#/labour/trades",
      "#/labour/report"];
    expect(own.every((r) => sme["hr"]?.includes(r))).toBe(true);
    expect(sme["manager"]?.filter((r) => r.startsWith("#/labour/")))
      .toEqual(["#/labour/crews", "#/labour/papers"]);
    for (const seat of ["it", "employee"]) {
      expect(sme[seat]?.filter((r) => r.startsWith("#/labour/"))).toEqual([]);
    }
    // A read-only seat is never listed a link that would land on a wall.
    for (const seat of Object.keys(sme).filter((x) =>
      x.includes("readonly"))) {
      expect([seat, sme[seat]?.filter((r) => r.startsWith("#/labour/"))])
        .toEqual([seat, []]);
    }
    const insurer = list("e2e/leak-routes.t/najma.json");
    for (const seat of Object.keys(insurer)) {
      expect(insurer[seat]?.some((r) => r.startsWith("#/labour/")))
        .toBe(false);
    }
    const dir = resolve(process.cwd(), "e2e/leak-routes.d");
    for (const f of readdirSync(dir)) {
      const bank = list(`e2e/leak-routes.d/${f}`);
      for (const seat of Object.keys(bank)) {
        expect([f, seat, bank[seat]?.some((r) => r.startsWith("#/labour/"))])
          .toEqual([f, seat, false]);
      }
    }
  });
});
