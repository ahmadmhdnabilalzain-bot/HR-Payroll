import {
  buildDemoCompany,
  countExpiries,
  expiryFeed,
  serializeDemo,
} from "@payroll/demo-data";
import { STAFF } from "@payroll/demo-data/roster-data";
import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { cleanup, fireEvent, render, screen, within }
  from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CommissionsView } from "../../src/commissions/CommissionsView";
import { statements, windowDays } from "../../src/commissions/source";
import {
  AGENTCOM_INITIAL,
  reduceAgentCom,
} from "../../src/commissions/state";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData, buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, INITIAL, reduce } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { resolveItem } from "../../src/item/resolve";
import { registry } from "../../src/kernel/registry";
import { areasFor } from "../../src/nav/registry";
import { PayArea } from "../../src/pay/PayArea";
import { RolesView } from "../../src/regulated-roles/RolesView";
import { roleIds } from "../../src/regulated-roles/source";
import { tenantCompany } from "../../src/tenant/company";
import { setTenantConfig } from "../../src/tenant/tenant";
import { ToastProvider } from "../../src/ui/Toast";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/**
 * Steps 4 and 5 on the web side, and the insurer's Setup editors: the
 * tenant chooses the workforce, the bank does not move, sales commission
 * is the bank's alone, the two insurer editors change what every reader
 * shows, and the register's records reach the expiry feed for the
 * insurer only.
 */
const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};
const use = (id: string): void => setTenantConfig(config(id));

// jsdom has no modal dialog: a stand-in that opens and closes it.
const proto = HTMLDialogElement.prototype;
proto.showModal ??= function (this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
proto.close ??= function (this: HTMLDialogElement) {
  this.removeAttribute("open");
};

afterEach(() => {
  cleanup();
  setTenantConfig(null);
});

const BANK_NAMES = new Set(STAFF.map((p) => p.name));
const BANK_DEPTS = ["Retail and branches", "Corporate banking"];

describe("each tenant has its own workforce", () => {
  it("the bank keeps the bank's people and departments", () => {
    use("zarqan");
    const d = buildDemoData();
    const names = d.people.people().map((p) => p.name.en);
    expect(names).toHaveLength(31);
    expect(names.every((n) => BANK_NAMES.has(n))).toBe(true);
    expect(d.companyName.en).toBe("Zarqan Demo Bank");
    const depts = d.departments().map((x) => x.name.en);
    for (const w of BANK_DEPTS) expect(depts).toContain(w);
  });

  it.each([["najma", "Najma Demo Insurance"],
    ["mirsal", "Mirsal Demo Contracting"]])(
    "%s: its own name, people, departments and sites", (id, name) => {
      use(id);
      const d = buildDemoData();
      expect(d.companyName.en).toBe(name);
      const people = d.people.people();
      expect(people).toHaveLength(31);
      expect(people.filter((p) => BANK_NAMES.has(p.name.en))).toEqual([]);
      const depts = d.departments().map((x) => x.name.en);
      for (const w of BANK_DEPTS) expect(depts).not.toContain(w);
      const text = JSON.stringify(people, (_k, v: unknown) =>
        typeof v === "bigint" ? v.toString() : v);
      expect(text).not.toMatch(/Zarqan|Khalidiya|Al Ain|Teller/);
      // The company the intelligence modules read is the same company.
      expect(tenantCompany().company.name).toBe(name);
    });

  it("the tenants differ in pay, and the bank is unchanged after them",
    () => {
      const net = (id: string): bigint => {
        use(id);
        return buildDemoData().headline().netTotalFils;
      };
      const [b, n, m] = [net("zarqan"), net("najma"), net("mirsal")];
      expect(b).toBe(93373094n);
      expect(new Set([b, n, m]).size).toBe(3);
      expect(net("zarqan")).toBe(93373094n);
    });
});

describe("sales commission is the bank's, hidden for the others", () => {
  const hr = (): string[] => areasFor("hr").map((a) => a.id);

  it("the area and the module follow the sector", () => {
    use("zarqan");
    expect(hr()).toContain("pay.commission");
    use("najma");
    expect(hr()).not.toContain("pay.commission");
    use("mirsal");
    expect(hr()).not.toContain("pay.commission");
    expect(registry().ownerOf("area", "pay.commission"))
      .toBe("sales-commission");
  });

  it("a direct address answers 'not on for your company'", async () => {
    for (const id of ["najma", "mirsal"]) {
      use(id);
      render(<LocaleProvider><DemoProvider source={buildDemoSource()}>
        <ToastProvider><PayArea rest={["commission"]} /></ToastProvider>
      </DemoProvider></LocaleProvider>);
      expect((await screen.findAllByText(/is not on for your company/))
        .length).toBeGreaterThan(0);
      cleanup();
    }
  });
});

describe("the commission setting is an editor that changes the readers",
  () => {
    it("the newest edit not undone wins; an undo restores the last", () => {
      use("najma");
      expect(windowDays(INITIAL)).toBe(60);
      const edit = (value: number) => ({ type: "agentcom-setting" as const,
        edit: { key: "clawbackWindowDays" as const, value, what: "set",
          by: "emp-028", role: "hr" as const, on: "2026-10-27" } });
      let s = reduceAgentCom(AGENTCOM_INITIAL, edit(30));
      s = reduceAgentCom(s, edit(45));
      expect(windowDays(s)).toBe(45);
      s = reduceAgentCom(s, { type: "agentcom-setting-undo", id: 2 });
      expect(windowDays(s)).toBe(30);
      s = reduceAgentCom(s, { type: "agentcom-setting-undo", id: 1 });
      expect(windowDays(s)).toBe(60);
      // The statements read the window they are given.
      const wide = statements(60).flatMap((x) => x.clawbacks)
        .filter((c) => c.inWindow).length;
      const narrow = statements(30).flatMap((x) => x.clawbacks)
        .filter((c) => c.inWindow).length;
      expect(narrow).toBeLessThan(wide);
    });

    it("HR edits it on the page, and the page shows the change",
      async () => {
        use("najma");
        render(<LocaleProvider><DemoProvider source={buildDemoSource()}>
          <ToastProvider><CommissionsView rest={["settings"]} />
          </ToastProvider></DemoProvider></LocaleProvider>);
        await screen.findByText("Commission settings");
        expect(screen.getByText("60 days")).toBeTruthy();
        fireEvent.click(screen.getAllByRole("button", { name: /^Edit/ })[0]!);
        const dialog = await screen.findByRole("dialog");
        const input = within(dialog).getByRole("textbox");
        fireEvent.change(input, { target: { value: "0" } });
        fireEvent.click(within(dialog).getByRole("button",
          { name: /^Save/ }));
        expect((await within(dialog).findByRole("alert")).textContent)
          .toMatch(/1 to 365/);
        fireEvent.change(input, { target: { value: "45" } });
        fireEvent.click(within(dialog).getByRole("button",
          { name: /^Save/ }));
        expect((await screen.findAllByText("45 days")).length)
          .toBeGreaterThan(0);
      });

    it("a manager and the IT manager are walled out of it", async () => {
      use("najma");
      for (const role of ["manager", "it", "employee"] as const) {
        localStorage.setItem("signedIn", role);
        render(<LocaleProvider><DemoProvider source={buildDemoSource()}>
          <ToastProvider><CommissionsView rest={["settings"]} />
          </ToastProvider></DemoProvider></LocaleProvider>);
        expect(screen.queryByText("Commission settings")).toBeNull();
        cleanup();
      }
      localStorage.removeItem("signedIn");
      for (const role of ["manager", "it", "employee"] as const) {
        expect(areasFor(role).map((a) => a.id))
          .not.toContain("commissions.settings");
      }
    });
  });

describe("the regulated role list is an editor that changes the readers",
  () => {
    const stamp = { by: "emp-028", role: "hr" as const,
      on: "2026-10-27" };

    it("an added role shows, a removed role goes, undo restores", () => {
      use("najma");
      const base = roleIds(INITIAL);
      expect(base).toHaveLength(5);
      let s = reduce(INITIAL, { type: "regrole-list", edit: { kind: "add",
        roleId: "head-of-claims", what: "x", ...stamp } });
      expect(roleIds(s)).toEqual([...base, "head-of-claims"]);
      s = reduce(s, { type: "regrole-list", edit: { kind: "remove",
        roleId: "head-of-claims", what: "x", ...stamp } });
      expect(roleIds(s)).toEqual(base);
      s = reduce(s, { type: "regrole-list-undo", id: 2 });
      expect(roleIds(s)).toEqual([...base, "head-of-claims"]);
      s = reduce(s, { type: "regrole-list-undo", id: 1 });
      expect(roleIds(s)).toEqual(base);
    });

    it("HR adds a role on the page; a role with a record stays",
      async () => {
        use("najma");
        render(<LocaleProvider><DemoProvider source={buildDemoSource()}>
          <ToastProvider><RolesView rest={["list"]} /></ToastProvider>
        </DemoProvider></LocaleProvider>);
        await screen.findByText("Regulated role list");
        fireEvent.click(screen.getAllByRole("button", { name: /^Edit/ })[0]!);
        let dialog = await screen.findByRole("dialog");
        fireEvent.change(within(dialog).getByRole("textbox"),
          { target: { value: "Head of claims" } });
        fireEvent.click(within(dialog).getByRole("button",
          { name: /^Save/ }));
        expect((await screen.findAllByText("Head of claims")).length)
          .toBeGreaterThan(0);
        // Taking off a role that has a record is refused.
        fireEvent.click(screen.getAllByRole("button", { name: /^Edit/ })[1]!);
        dialog = await screen.findByRole("dialog");
        fireEvent.change(within(dialog).getByRole("textbox"),
          { target: { value: "Head of risk" } });
        fireEvent.click(within(dialog).getByRole("button",
          { name: /^Save/ }));
        expect((await within(dialog).findByRole("alert")).textContent)
          .toMatch(/record on file/);
      });
  });

describe("the register's records are in the expiry feed, insurer only",
  () => {
    const feedIds = (id: string): string[] => {
      use(id);
      return buildDemoData().expiry.feed().map((r) => r.id);
    };

    it("rows for the dated records of the insurer's listed roles", () => {
      use("najma");
      const rows = buildDemoData().expiry.feed()
        .filter((r) => r.kind === "regulated-role");
      // Head of risk has a record with no end date: no row.
      expect(rows.map((r) => r.id).sort()).toEqual(["reg-chief-executive",
        "reg-head-of-compliance", "reg-head-of-finance"]);
      const risk = rows.find((r) => r.id === "reg-head-of-finance")!;
      expect(risk.bucket).toBe("30");
      expect(risk.numberMasked).toMatch(/^Record \*{4}\d\d$/);
      expect(risk.display.kind).toBe("Role record");
    });

    it("the bank and the contractor have none, and the bank's counts " +
      "are the bank's", () => {
      for (const id of ["zarqan", "mirsal"]) {
        expect(feedIds(id).filter((x) => x.startsWith("reg-"))).toEqual([]);
      }
      use("zarqan");
      const d = buildDemoData();
      const c = d.expiry.count(d.expiry.feed());
      expect(c).toEqual(countExpiries(expiryFeed(buildDemoCompany())));
      use("najma");
      const d2 = buildDemoData();
      const c2 = d2.expiry.count(d2.expiry.feed());
      expect(c2.total).toBe(c.total + 2);
    });
  });

describe("the bank, reached through its own pack, is the shipped bank", () => {
  it("the company the app builds for the default tenant is unchanged", () => {
    use("zarqan");
    const through = serializeDemo(tenantCompany());
    setTenantConfig(null);
    expect(serializeDemo(buildDemoCompany())).toBe(through);
  });
});

describe("one feed everywhere for the insurer", () => {
  it("the holder's papers, the feed and the item page agree", () => {
    use("najma");
    const d = buildDemoData();
    const feed = d.expiry.feed().map((r) => r.id);
    expect(feed).toContain("reg-head-of-compliance");
    // The holder (emp-024) lists the same row among their papers.
    expect(d.people.documentsOf("emp-024").map((x) => x.id))
      .toContain("reg-head-of-compliance");
    const c = { d, s: { ...INITIAL, role: "hr" as const }, time: null };
    const found = resolveItem(c, "expiry", "reg-head-of-compliance");
    expect(found.status).toBe("ok");
    if (found.status !== "ok") return;
    // A role record has no renewal task: its page is the register's.
    expect(found.model.fix).toEqual({ kind: "regrole",
      id: "head-of-compliance" });
    expect(found.model.how.join(" ")).not.toMatch(/uploads/);
    use("zarqan");
    const bank = buildDemoData();
    expect(bank.people.documentsOf("emp-024").map((x) => x.id))
      .not.toContain("reg-head-of-compliance");
  });
});

describe("a save writes its Setup audit line", () => {
  it("the commission setting and the role list", () => {
    use("najma");
    const d = buildDemoData();
    const s = { ...INITIAL, role: "hr" as const };
    const a = auditFor({ type: "agentcom-setting", edit: {
      key: "clawbackWindowDays", value: 45, what: "set to 45",
      by: "emp-028", role: "hr", on: "2026-10-27" } }, s, d);
    expect([a?.action, a?.area]).toEqual([
      "setup.commission-setting-changed", "setup"]);
    expect(a?.summary).toContain("changed a commission setting");
    const b = auditFor({ type: "regrole-list", edit: { kind: "add",
      roleId: "head-of-claims", what: "x", by: "emp-028", role: "hr",
      on: "2026-10-27" } }, s, d);
    expect(b?.action).toBe("setup.regulated-role-list-changed");
    expect(b?.summary).toContain("added the role Head of claims");
  });
});

describe("a read-only seat reads the editors and cannot save", () => {
  it("the chairman sees the settings with no Edit button", async () => {
    use("najma");
    localStorage.setItem("signedIn", "chairman");
    render(<LocaleProvider><DemoProvider source={buildDemoSource()}>
      <ToastProvider><CommissionsView rest={["settings"]} />
      </ToastProvider></DemoProvider></LocaleProvider>);
    await screen.findByText("Commission settings");
    expect(screen.queryAllByRole("button", { name: /^Edit/ })).toHaveLength(0);
    cleanup();
    render(<LocaleProvider><DemoProvider source={buildDemoSource()}>
      <ToastProvider><RolesView rest={["list"]} /></ToastProvider>
    </DemoProvider></LocaleProvider>);
    await screen.findByText("Regulated role list");
    expect(screen.queryAllByRole("button", { name: /^Edit/ })).toHaveLength(0);
    localStorage.removeItem("signedIn");
  });
});
