import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  AS_OF,
  buildDemoCompany,
  monthChange,
  tickerPayoutOf,
} from "@payroll/demo-data";
import { fils, formatAed } from "@payroll/engine";
import {
  PACKS,
  resolvePack,
  type TenantConfig,
} from "@payroll/tenant";
import { cleanup, render, screen } from "@testing-library/react";
import { useEffect, type ComponentType, type ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import {
  buildDemoData,
  buildDemoSource,
} from "../../src/demo/data/adapter";
import {
  DemoProvider,
  INITIAL,
  reduce,
  useDemo,
  type Action,
  type DemoState,
  type Role,
} from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { companyBoard, gmBoard, hrBoard } from "../../src/home/board/tiles";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { createT } from "../../src/i18n/t";
import { ItemPage } from "../../src/item/ItemPage";
import { resolveItem } from "../../src/item/resolve";
import { registry } from "../../src/kernel/registry";
import { ALL_AREAS } from "../../src/nav/areas";
import { areasFor, panelOf, routeOf, WORD, WORD_ICON }
  from "../../src/nav/registry";
import { commands } from "../../src/shell/commands";
import { findMoney } from "../../src/ui/moneyScan";
import { LETTERHEAD } from "../../src/pdf/letterhead";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { paySub } from "../../src/tenant/salary";
import { statementDoc } from "../../src/commissions/docs";
import { statementOf, statements, totals, windowDays }
  from "../../src/commissions/source";
import { roleIds, roleRows } from "../../src/regulated-roles/source";
import { enabled, areaOn, sectionOn, itemKindOn }
  from "../../src/tenant/modules";
import { setTenantConfig, words } from "../../src/tenant/tenant";
import { ToastProvider } from "../../src/ui/Toast";
import { VIEWS, type ViewProps } from "../../src/views";
import { pdfText } from "../helpers/pdf-text";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * Four tenants from one codebase (tenant spec 8, T6, T9): the demo
 * bank, the demo insurer, a small contractor and the first client's
 * pack, El Nilein Bank (bank layer, the demo bank's fictional roster).
 * Each shows its own
 * words and modules; the bank's headline numbers do not move. Each
 * tenant also has its own workforce (spec steps 4 and 5): its own
 * people, departments, grades and pay (tenant-workforce.test.ts).
 */
const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
const TENANTS = ["zarqan", "najma", "mirsal", "elnilein"] as const;
const INSURER_ONLY = ["commissions", "regulated-roles"] as const;
const use = (id: string): void => setTenantConfig(config(id));

afterEach(() => {
  cleanup();
  setTenantConfig(null);
});

describe("each tenant has its own words", () => {
  it("name, employer word, sector and salary-file route", () => {
    const want = {
      zarqan: ["Zarqan Demo Bank", "the bank", "bank", "excluded"],
      najma: ["Najma Demo Insurance", "the insurer", "insurer",
        "unconfirmed"],
      mirsal: ["Mirsal Demo Contracting", "the company", "sme",
        "required"],
      elnilein: ["El Nilein Bank", "the bank", "bank", "excluded"],
    } as const;
    for (const id of TENANTS) {
      use(id);
      const c = config(id);
      const [name, the, profile, route] = want[id];
      expect([id, c.identity.name, words().theEmployer, c.sector.profile,
        c.payroll.wps]).toEqual([id, name, the, profile, route]);
    }
  });

  it("no tenant carries another's name or the bank's words", () => {
    const text = (id: string): string => JSON.stringify(config(id));
    expect(text("najma")).not.toMatch(
      /Zarqan|Mirsal|El Nilein|\bthe bank\b/i);
    expect(text("mirsal")).not.toMatch(
      /Zarqan|Najma|El Nilein|\bthe bank\b/i);
    expect(text("zarqan")).not.toMatch(/Najma|Mirsal|El Nilein/);
    // The client's pack is a bank, so "the bank" is its own word; it
    // carries no other tenant's name.
    expect(text("elnilein")).not.toMatch(/Zarqan|Najma|Mirsal/);
  });

  it("the letterhead and a PDF carry the tenant's own name", () => {
    for (const [id, name] of [["zarqan", "Zarqan Demo Bank"],
      ["najma", "Najma Demo Insurance"],
      ["mirsal", "Mirsal Demo Contracting"],
      ["elnilein", "El Nilein Bank"]] as const) {
      use(id);
      expect(LETTERHEAD.name).toBe(name);
      const out = pdfText(buildPdfBytes({ kind: "report", title: "Check",
        sections: [{ paragraphs: ["x"] }] })).join("\n");
      expect(out).toContain(name);
      for (const other of ["Zarqan Demo Bank", "Najma Demo Insurance",
        "Mirsal Demo Contracting", "El Nilein Bank"]) {
        if (other !== name) expect(out).not.toContain(other);
      }
    }
  });

  it("the bank's letterhead is the one it always had", () => {
    use("zarqan");
    expect(LETTERHEAD.address[0]).toBe("Head office, Corniche Road West");
    expect(LETTERHEAD.tagline).toBe("Human resources and payroll");
    expect(LETTERHEAD.foot).toBe("Fictional demo data");
  });

  it("the insurer's salary-file route says not confirmed, no verdict",
    () => {
      use("najma");
      const t = createT("en");
      expect(paySub(t)).toContain("is not confirmed");
      expect(paySub(t)).not.toMatch(/lawful|compliant|exempt/i);
      use("zarqan");
      expect(paySub(t)).not.toMatch(/Wage Protection|not confirmed/);
    });
});

describe("T9: a hidden module is absent everywhere, present elsewhere",
  () => {
    const roles: Role[] = ["hr", "gm"];
    const ids = (t: string): string[] => {
      use(t);
      return areasFor("hr").map((a) => a.id);
    };

    it("the flag follows the sector, and a pack override wins", () => {
      for (const m of INSURER_ONLY) {
        use("zarqan");
        expect([m, enabled(m)]).toEqual([m, false]);
        use("mirsal");
        expect([m, enabled(m)]).toEqual([m, false]);
        use("najma");
        expect([m, enabled(m)]).toEqual([m, true]);
      }
      // The bank with a pack that switches the module on shows it.
      const bank = config("zarqan");
      setTenantConfig({ ...bank, modules: { ...bank.modules,
        commissions: { enabled: true, flags: {}, settings: {} } } });
      expect(enabled("commissions")).toBe(true);
      expect(enabled("regulated-roles")).toBe(false);
      // And the insurer with the module switched off hides it.
      const ins = config("najma");
      setTenantConfig({ ...ins, modules: { ...ins.modules,
        commissions: { enabled: false, flags: {}, settings: {} } } });
      expect(enabled("commissions")).toBe(false);
      expect(areasFor("hr").map((a) => a.id))
        .not.toContain("commissions.statements");
    });

    it("every module a layer or pack names is a registered module", () => {
      const known = new Set(registry().modules.map((m) => m.id));
      for (const id of TENANTS) {
        for (const m of Object.keys(config(id).modules)) {
          expect([id, m, known.has(m)]).toEqual([id, m, true]);
        }
      }
    });

    it("navigation, search and the reports list leave it out", () => {
      const bank = ids("zarqan");
      const sme = ids("mirsal");
      const insurer = ids("najma");
      const own = ALL_AREAS.filter((a) => a.id.startsWith("commissions.") ||
        a.id.startsWith("regroles.")).map((a) => a.id);
      expect(own).toHaveLength(7);
      for (const a of own) {
        expect([a, bank.includes(a)]).toEqual([a, false]);
        expect([a, sme.includes(a)]).toEqual([a, false]);
        expect([a, insurer.includes(a)]).toEqual([a, true]);
      }
      // Sales commission is the bank's: the others do not show it.
      expect(bank).toContain("pay.commission");
      expect(sme).not.toContain("pay.commission");
      expect(insurer).not.toContain("pay.commission");
      // El Nilein is on the bank layer: the bank's areas, no others.
      expect(ids("elnilein")).toEqual(bank);
      // Everything else is shown to all three, in the same order.
      const rest = (l: string[]): string[] => l.filter((x) =>
        !own.includes(x) && x !== "pay.commission" &&
        !x.startsWith("labour."));
      expect(rest(insurer)).toEqual(rest(bank));
      expect(rest(sme)).toEqual(rest(bank));
      // The reports list is the same filter.
      use("najma");
      const listed = panelOf("hr", "reports").flatMap((g) => g.areas)
        .map((a) => a.id);
      expect(listed).toContain("commissions.report");
      expect(listed).toContain("regroles.report");
      use("zarqan");
      const bankListed = panelOf("hr", "reports").flatMap((g) => g.areas)
        .map((a) => a.id);
      expect(bankListed).not.toContain("commissions.report");
    });

    it("every enabled module is reachable by HR and the GM", () => {
      use("najma");
      for (const role of roles) {
        const reach = areasFor(role).map((a) => a.id);
        for (const a of ["commissions.statements", "commissions.clawbacks",
          "regroles.register"]) {
          expect([role, a, reach.includes(a)]).toEqual([role, a, true]);
        }
      }
      // The IT manager, a manager and an employee never reach them.
      for (const role of ["it", "manager", "employee"] as const) {
        const reach = areasFor(role).map((a) => a.id);
        expect(reach.filter((a) => a.startsWith("commissions.") ||
          a.startsWith("regroles."))).toEqual([]);
      }
    });

    it("the Home board adds the tiles only for the insurer", () => {
      const d = buildDemoData();
      const hr = { ...INITIAL, role: "hr" as const };
      const gm = { ...INITIAL, role: "gm" as const };
      use("zarqan");
      const bankHr = hrBoard(d, hr).map((t) => t.id).sort();
      expect(bankHr).toEqual(["compliance", "documents", "government",
        "hiring", "insurance", "kpis", "leave", "letters", "moments",
        "recognition", "requests", "reviews", "today"]);
      const bankGm = gmBoard(d, gm).map((t) => t.id);
      use("najma");
      const insHr = hrBoard(d, hr).map((t) => t.id);
      expect(insHr.filter((x) => !bankHr.includes(x)).sort())
        .toEqual(["commissions", "regulated"]);
      expect(gmBoard(d, gm).map((t) => t.id)
        .filter((x) => !bankGm.includes(x)).sort())
        .toEqual(["commissions", "regulated"]);
      // The tiles carry no person's name and no pay figure.
      const regulated = hrBoard(d, hr).find((t) => t.id === "regulated")!;
      expect(JSON.stringify(regulated)).not.toMatch(/AED|Khalid|Hessa/);
    });

    it("the inbox and the providers leave it out", () => {
      const r = registry();
      const off = (m: string): boolean => !INSURER_ONLY.includes(m as never);
      // Only these stay: they belong to no tenant flag. (Updated for
      // walkfix-4: Purchase and OKR each add a manager card, "my-purchase"
      // and "my-checkins"; neither is hidden by this tenant's flags. The
      // polls and points tiles are defined here but shown only while their
      // Setup switch is on (TileDef.when), so they are listed beside them.)
      expect(r.tiles(off).map((t) => t.id).sort())
        .toEqual(["my-checkins", "my-purchase", "points", "polls",
          "recognition", "resignations"]);
      expect(r.tiles()).toHaveLength(8);
      use("zarqan");
      expect(sectionOn("commissions")).toBe(false);
      expect(areaOn("commissions.report")).toBe(false);
      expect(itemKindOn("agent-statement")).toBe(false);
      use("najma");
      expect(sectionOn("commissions")).toBe(true);
      expect(itemKindOn("regulated-role")).toBe(true);
    });

    it("an item page of a hidden module is not found", () => {
      const d = buildDemoData();
      const c = { d, s: { ...INITIAL, role: "hr" as const }, time: null };
      use("zarqan");
      expect(resolveItem(c, "agent-statement", "ag-001").status)
        .toBe("missing");
      expect(resolveItem(c, "regulated-role", "head-of-risk").status)
        .toBe("missing");
      use("najma");
      expect(resolveItem(c, "agent-statement", "ag-001").status)
        .toBe("ok");
      expect(resolveItem(c, "regulated-role", "head-of-risk").status)
        .toBe("ok");
    });

    it("a hidden route answers 'not on for your company'", async () => {
      const source = buildDemoSource();
      const View = VIEWS["commissions"]!;
      use("zarqan");
      render(<LocaleProvider><DemoProvider source={source}>
        <ToastProvider><View rest={["statements"]} /></ToastProvider>
      </DemoProvider></LocaleProvider>);
      expect((await screen.findAllByText(/is not on for your company/))
        .length).toBeGreaterThan(0);
      cleanup();
      use("najma");
      render(<LocaleProvider><DemoProvider source={source}>
        <ToastProvider><View rest={["statements"]} /></ToastProvider>
      </DemoProvider></LocaleProvider>);
      expect((await screen.findAllByText("Agent and broker commission"))
        .length).toBeGreaterThan(0);
      expect(screen.queryByText(/is not on for your company/)).toBeNull();
    });

    it("the insurer's statement page opens with its downloads",
      async () => {
        use("najma");
        const source = buildDemoSource();
        render(<LocaleProvider><DemoProvider source={source}>
          <ToastProvider>
            <ItemPage rest={["agent-statement", "br-001"]} />
          </ToastProvider></DemoProvider></LocaleProvider>);
        expect((await screen.findAllByText(/Gulf Shield Brokers/)).length)
          .toBeGreaterThan(0);
        expect(await screen.findByText("Download PDF")).toBeTruthy();
      });
  });

describe("the insurer's commission statements", () => {
  it("lines, clawbacks and carried balances add up", () => {
    use("najma");
    for (const s of statements(60)) {
      const lines = s.lines.reduce((n, l) => n + l.commission, 0n);
      expect(s.commission).toBe(fils(lines));
      expect(s.net).toBe(fils(s.commission - s.clawback - s.carriedIn));
      expect(s.payable - s.carriedOut).toBe(s.net);
      expect(s.payable >= 0n && s.carriedOut >= 0n).toBe(true);
      // Never both at once.
      expect(s.payable === 0n || s.carriedOut === 0n).toBe(true);
    }
    const t = totals(60);
    expect(t.count).toBe(7);
    expect(statements(60).some((s) => s.carriedOut > 0n)).toBe(true);
  });

  it("the window is the company's setting", () => {
    use("najma");
    const wide = statementOf(windowDays(INITIAL), "ag-003")!;
    expect(wide.clawbacks.map((c) => c.inWindow)).toEqual([true, false]);
    const c = config("najma");
    setTenantConfig({ ...c, modules: { ...c.modules, commissions: {
      enabled: true, flags: {},
      settings: { clawbackWindowDays: 30 } } } });
    const narrow = statementOf(windowDays(INITIAL), "ag-003")!;
    expect(narrow.clawbacks.map((x) => x.inWindow)).toEqual([false, false]);
    expect(narrow.clawback).toBe(fils(0n));
    expect(wide.clawback > 0n).toBe(true);
  });

  it("the statement document says no tax is modelled and names the tenant",
    () => {
      use("najma");
      const st = statementOf(60, "br-001")!;
      const out = pdfText(buildPdfBytes(statementDoc(st, undefined, 60)))
        .join("\n");
      expect(out).toContain("Najma Demo Insurance");
      expect(out).toContain("not modelled");
      expect(out).toContain("Gulf Shield Brokers");
    });
});

describe("the regulated-role register", () => {
  it("shows the company's roles with On file, Expires or Missing", () => {
    use("najma");
    const rows = roleRows(AS_OF, roleIds(INITIAL));
    expect(rows.map((r) => r.roleId)).toEqual(["chief-executive",
      "head-of-compliance", "head-of-risk", "head-of-internal-audit",
      "head-of-finance"]);
    const by = Object.fromEntries(rows.map((r) => [r.roleId, r.state]));
    expect(by).toEqual({ "chief-executive": "on-file",
      "head-of-compliance": "expires", "head-of-risk": "on-file",
      "head-of-internal-audit": "missing", "head-of-finance": "expires" });
  });

  it("a tenant that lists no role has an empty register", () => {
    use("zarqan");
    expect(roleRows(AS_OF, roleIds(INITIAL))).toEqual([]);
  });
});

describe("T6: the bank's headline numbers do not move", () => {
  const check = (): void => {
    const d = buildDemoData();
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(formatAed(fils(h.netTotalFils))).toBe("AED 933,730.94");
    expect(h.grossTotalFils).toBe(93868094n);
    expect(formatAed(fils(h.grossTotalFils))).toBe("AED 938,680.94");
    expect(h.sifTotalFils).toBe(90843094n);
    expect(formatAed(fils(h.sifTotalFils))).toBe("AED 908,430.94");
    expect(h.heldNetFils).toBe(2530000n);
    expect(formatAed(fils(h.heldNetFils))).toBe("AED 25,300.00");
    expect(waitingCount(d, { ...INITIAL, role: "hr" })).toBe(4);
    const c = buildDemoCompany();
    const change = monthChange(c).reduce((n, x) => n + x.change, 0n);
    expect(formatAed(fils(change))).toBe("-AED 19,669.06");
    const leaver = c.employees.find((x) => x.cases.includes("leaver"))!;
    const p = tickerPayoutOf(c, { employeeId: leaver.id,
      lastDay: leaver.leavingDate!, reason: "", enteredBy: "",
      enteredOn: "" })!;
    expect(formatAed(p.total)).toBe("AED 191,702.27");
  };

  it("under the bank tenant", () => {
    use("zarqan");
    check();
  });

  it("unchanged after the insurer modules were used and the tenant " +
    "switched back", () => {
    use("najma");
    statements(60);
    roleRows(AS_OF, roleIds(INITIAL));
    use("zarqan");
    check();
  });

  it("under the client's pack the numbers are the bank's own", () => {
    use("elnilein");
    check();
  });

  it("the other two tenants run their own October pay", () => {
    const seen = new Set<bigint>([93373094n]);
    for (const id of ["najma", "mirsal"]) {
      use(id);
      const h = buildDemoData().headline();
      expect([id, h.netTotalFils > 0n]).toEqual([id, true]);
      expect([id, seen.has(h.netTotalFils)]).toEqual([id, false]);
      seen.add(h.netTotalFils);
    }
  });
});

describe("the new modules say nothing a person could take as a legal claim",
  () => {
    const strip = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:])\/\/.*$/gm, "$1");
    const files = (dir: string): string[] => readdirSync(dir)
      .flatMap((n) => {
        const p = join(dir, n);
        return statSync(p).isDirectory() ? files(p)
          : /\.(ts|tsx)$/.test(n) ? [p] : [];
      });
    const here = join(__dirname, "..", "..", "src");
    const mine = [...files(join(here, "commissions")),
      ...files(join(here, "regulated-roles")),
      join(here, "..", "..", "..", "packages", "demo-data", "src",
        "insurer-commission.ts"),
      join(here, "..", "..", "..", "packages", "demo-data", "src",
        "insurer-roles.ts")];

    it("no verdict words, no 'approve', no 'deduction'", () => {
      const bad = new RegExp("\\b(compliant|lawful|unlawful|approved?|" +
        "approval|reject|required by law|fit and proper|cleared|" +
        "certified|legally|deduction|deductions|deducted|guaranteed)\\b",
      "i");
      const found = mine.flatMap((f) => strip(readFileSync(f, "utf8"))
        .split("\n").filter((l) => bad.test(l)).map((l) =>
          `${f.slice(here.length)}: ${l.trim()}`));
      expect(found).toEqual([]);
    });

    it("no module file names a client or a bank", () => {
      const found = mine.filter((f) => /Zarqan|Najma|Mirsal|\bthe bank\b/i
        .test(strip(readFileSync(f, "utf8"))));
      expect(found.map((f) => f.slice(here.length))).toEqual([]);
    });
  });

describe("access, as the register says", () => {
  const ctx = (role: Role) => ({ d: buildDemoData(),
    s: { ...INITIAL, role }, time: null });
  const status = (role: Role, kind: "agent-statement" | "regulated-role",
    id: string): string => resolveItem(ctx(role), kind, id).status;

  it("a commission statement is HR's and the General manager's only", () => {
    use("najma");
    for (const [role, want] of [["hr", "ok"], ["gm", "ok"],
      ["manager", "denied"], ["employee", "denied"], ["it", "denied"]] as
      const) {
      expect([role, status(role, "agent-statement", "ag-001")])
        .toEqual([role, want]);
    }
  });

  it("a role record: HR, the GM and its holder; nobody else", () => {
    use("najma");
    const d = buildDemoData();
    const holder = (id: string): string => {
      const m = resolveItem(ctx("hr"), "regulated-role", id);
      if (m.status !== "ok") throw new Error("no record page");
      expect(m.model.personId).toBeNull();
      expect(m.model.pay).toBe(false);
      return m.model.involves[0] ?? "";
    };
    // The employee seat holds the internal audit role in the demo.
    expect(holder("head-of-internal-audit"))
      .toBe(personFor(d, "employee"));
    expect(status("employee", "regulated-role", "head-of-internal-audit"))
      .toBe("ok");
    for (const role of ["employee", "manager", "it"] as const) {
      expect([role, status(role, "regulated-role", "head-of-risk")])
        .toEqual([role, "denied"]);
    }
    expect(status("manager", "regulated-role", "head-of-internal-audit"))
      .toBe("denied");
    expect(status("it", "regulated-role", "head-of-internal-audit"))
      .toBe("denied");
    for (const role of ["hr", "gm"] as const) {
      expect(status(role, "regulated-role", "head-of-risk")).toBe("ok");
    }
  });
});

describe("the Company status board (the read-only seat)", () => {
  it("never gets the insurer's tiles, whatever the tenant", () => {
    const d = buildDemoData();
    const gm = { ...INITIAL, role: "gm" as const };
    for (const id of TENANTS) {
      use(id);
      expect(companyBoard(d, gm).map((t) => t.id)).not.toContain("regulated");
      expect(companyBoard(d, gm).map((t) => t.id))
        .not.toContain("commissions");
    }
  });

  it("the tiles link where the viewer can open", () => {
    const d = buildDemoData();
    use("najma");
    for (const role of ["hr", "gm"] as const) {
      const s = { ...INITIAL, role };
      const board = role === "hr" ? hrBoard(d, s) : gmBoard(d, s);
      for (const id of ["commissions", "regulated"]) {
        expect([role, id, board.find((t) => t.id === id)?.href])
          .toEqual([role, id, expect.stringMatching(
            /^#\/(commissions|regulated-roles)\//)]);
      }
    }
  });
});

describe("the command palette", () => {
  const goIds = (role: Role): string[] => {
    const state = { ...INITIAL, role, signedIn: true };
    const data = buildDemoData();
    const t = createT("en");
    return commands({ data, state, dispatch: () => undefined, t,
      lang: "en", toggleTheme: () => undefined,
      toggleLang: () => undefined, switchRole: () => undefined,
      areas: areasFor({ role, grants: [] }).map((a) => ({ id: a.id,
        label: a.label.en, icon: WORD_ICON[a.section],
        hint: t(WORD[a.section]), keywords: a.keywords ?? "",
        route: routeOf(a, { data, state }) })),
      peopleShown: true, payRunShown: true, timeOffShown: true,
      run: { canDecide: false } as never, month: "October" })
      .map((c) => c.id).filter((i) => i.startsWith("go:"));
  };

  it("offers the insurer's pages only to the insurer", () => {
    use("zarqan");
    expect(goIds("hr").filter((i) => /commissions|regroles/.test(i)))
      .toEqual([]);
    use("najma");
    expect(goIds("hr")).toEqual(expect.arrayContaining([
      "go:commissions.statements", "go:commissions.clawbacks",
      "go:regroles.register"]));
    expect(goIds("employee").filter((i) => /commissions|regroles/.test(i)))
      .toEqual([]);
  });
});

describe("the insurer's screens with amounts hidden", () => {
  function Hide() {
    const { dispatch } = useDemo();
    useEffect(() => { dispatch({ type: "toggle-amounts" }); }, [dispatch]);
    return null;
  }
  const view = (section: string, rest: string[]) => {
    const V = VIEWS[section as never] as ComponentType<ViewProps>;
    return <V rest={rest} />;
  };
  const screens: [string, () => ReactElement][] = [
    ["list", () => view("commissions", ["statements"])],
    ["clawbacks", () => view("commissions", ["clawbacks"])],
    ["report", () => view("commissions", ["report"])],
    ["statement", () => <ItemPage rest={["agent-statement", "ag-003"]} />],
    ["roles", () => view("regulated-roles", ["register"])],
  ];

  it("control: with amounts shown the list does hold figures", async () => {
    use("najma");
    const { container } = render(<LocaleProvider>
      <DemoProvider source={buildDemoSource()}><ToastProvider>
        {view("commissions", ["statements"])}</ToastProvider>
      </DemoProvider></LocaleProvider>);
    await screen.findAllByRole("heading");
    expect(findMoney(container.textContent ?? "").length).toBeGreaterThan(0);
  });

  for (const [name, el] of screens) {
    it(`${name}: no figure in text or attributes`, async () => {
      use("najma");
      const { container } = render(<LocaleProvider>
        <DemoProvider source={buildDemoSource()}><ToastProvider>
          <Hide />{el()}</ToastProvider></DemoProvider></LocaleProvider>);
      await screen.findAllByRole("heading");
      await new Promise((r) => setTimeout(r, 50));
      const seen = [container.textContent ?? "",
        ...[...container.querySelectorAll("*")].flatMap((n) =>
          ["aria-label", "title"].map((a) => n.getAttribute(a) ?? ""))];
      expect(seen.flatMap((t) => findMoney(t))).toEqual([]);
    });
  }
});

describe("the insurer's own actions never move the bank's figures", () => {
  it("reduce real steps, then read the headline and the waiting count", () => {
    use("najma");
    const steps: Action[] = [
      { type: "agentcom-prepare", month: "2026-10",
        prepared: { by: "emp-028", role: "hr", on: "2026-10-27" } },
      { type: "agentcom-decide", month: "2026-10",
        decision: { by: "emp-001", role: "gm", on: "2026-10-28",
          verdict: "signed" } },
      { type: "agentcom-book", month: "2026-10",
        booked: { by: "emp-028", role: "hr", on: "2026-10-29" } },
      { type: "regrole-signoff", roleId: "head-of-risk",
        signoff: { by: "emp-001", role: "gm", on: "2026-10-28" } },
    ];
    let s: DemoState = { ...INITIAL, role: "hr" };
    for (const a of steps) s = reduce(s, a);
    expect(s.agentMonths["2026-10"]?.booked).not.toBeNull();
    expect(s.regRoleSignoffs["head-of-risk"]).toBeDefined();
    const d = buildDemoData();
    expect(waitingCount(d, s)).toBe(4);
    // The insurer's own October pay: its people, not the bank's.
    expect(d.headline().netTotalFils).not.toBe(93373094n);
    // A step taken twice, or out of order, changes nothing.
    expect(reduce(s, steps[2]!)).toBe(s);
    expect(reduce(INITIAL, { type: "agentcom-book", month: "2026-10",
      booked: { by: "x", role: "hr", on: "2026-10-29" } })).toBe(INITIAL);
    // And the bank tenant reads its numbers, untouched by any of it.
    use("zarqan");
    const h = buildDemoData().headline();
    expect([h.netTotalFils, h.grossTotalFils, h.sifTotalFils,
      h.heldNetFils]).toEqual([93373094n, 93868094n, 90843094n, 2530000n]);
  });
});
