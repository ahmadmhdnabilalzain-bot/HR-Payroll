import { afterEach, describe, expect, it } from "vitest";
import {
  dependencyProblems,
  resolveSector,
  type Layer,
  type TenantConfig,
} from "@payroll/tenant";
import { buildRegistry, registry } from "../../src/kernel/registry";
import { deskOn } from "../../src/desk/flags";
import { deskPages, pageByPath } from "../../src/desk/pages";
import { parseDeskItem } from "../../src/desk/define";
import { setTenantConfig } from "../../src/tenant/tenant";
import { resolveItem } from "../../src/item/resolve";
import { ctx, d, start, t } from "../helpers/desk";

/**
 * Every desk idea is a kernel module: it is on or off per tenant, and
 * an off module leaves no area, no item page and no route content.
 * The checks run over every page found in `src/desk/*`, so a new idea
 * is covered the day it is added.
 */
const ideas = (): string[] => deskPages().map((p) => p.id);

/** Pages that open for any working seat, the IT manager included: they
 * show the person's own records, no one else's and no pay. Every other
 * page names people or pay and is closed to IT. Append only. */
const OPEN_TO_IT = ["trees", "dates", "paste", "concierge", "safety",
  "week", "access", "ip-leak"];
/** Pages a read-only seat may open (none shows people or pay). */
const OPEN_TO_READ_ONLY = ["trees", "dates"];

const tenant = (sector: "bank" | "insurer" | "sme", client: Layer = {})
  : TenantConfig => resolveSector(sector, client);

const off = (id: string): Layer => ({ modules: { [id]: { enabled: false,
  flags: {}, settings: {} } } });

const areaIds = (): string[] => buildRegistry(registry().modules).areas()
  .map((a) => a.id).filter((id) => id.startsWith("desk."));

afterEach(() => setTenantConfig(null));

describe("desk modules are registered like any module", () => {
  it("each page has a module of the same id, requiring the host", () => {
    const mods = registry().modules;
    for (const p of deskPages()) {
      const m = mods.find((x) => x.id === p.id);
      expect(m, p.id).toBeDefined();
      expect(m?.requires, p.id).toEqual(["desk"]);
      expect(m?.permissions, p.id).toEqual([`desk.${p.path}`]);
    }
    expect(ideas().length).toBeGreaterThanOrEqual(7);
  });
  it("the manifests have no dependency problem on any sector", () => {
    for (const sector of ["bank", "insurer", "sme"] as const) {
      expect(dependencyProblems(tenant(sector), registry().modules)
        .filter((p) => p.module.startsWith("desk")), sector).toEqual([]);
    }
  });
});

describe("a module that is off leaves nothing behind", () => {
  it("every idea is on for a bank, an insurer and an SME by default", () => {
    for (const sector of ["bank", "insurer", "sme"] as const) {
      setTenantConfig(tenant(sector));
      for (const id of ideas()) expect(deskOn(id), `${sector} ${id}`)
        .toBe(true);
    }
  });
  it("switching one off removes its areas, and only its areas", () => {
    for (const sector of ["bank", "insurer", "sme"] as const) {
      for (const p of deskPages()) {
        setTenantConfig(tenant(sector));
        const all = areaIds();
        setTenantConfig(tenant(sector, off(p.id)));
        const some = areaIds();
        expect(deskOn(p.id), `${sector} ${p.id}`).toBe(false);
        const gone = all.filter((id) => !some.includes(id));
        expect(gone.length, `${sector} ${p.id}`).toBeGreaterThan(0);
        expect(gone.every((id) => id.startsWith("desk.")), p.id).toBe(true);
        expect(some.length, `${sector} ${p.id}`)
          .toBe(all.length - gone.length);
      }
    }
  });
  it("switching the host off switches every idea off", () => {
    setTenantConfig(tenant("sme", off("desk")));
    for (const id of ideas()) expect(deskOn(id), id).toBe(false);
    expect(areaIds()).toEqual([]);
  });
  it("an off idea has no item page, for any seat", () => {
    for (const p of deskPages().filter((x) => x.item !== undefined)) {
      setTenantConfig(tenant("bank", off(p.id)));
      for (const role of ["hr", "gm", "manager", "employee", "it"] as
        const) {
        const s = start(role);
        expect(resolveItem({ d, s, time: t }, "desk", `${p.path}.x`)
          .status, `${p.id} ${role}`).toBe("missing");
      }
    }
  });
});

describe("the page contract", () => {
  it("paths are unique and each page names who may open it", () => {
    const paths = deskPages().map((p) => p.path);
    expect(new Set(paths).size).toBe(paths.length);
    for (const p of deskPages()) {
      const v = ctx(start("hr")).viewer;
      expect(typeof p.mayOpen(v), p.id).toBe("boolean");
      expect(p.verbs, p.id).toBeDefined();
    }
  });
  it("the IT seat and the read-only seat open no page with people data",
    () => {
      const it_ = ctx(start("it")).viewer;
      const ro = ctx({ ...start("gm"), readOnly: true }).viewer;
      for (const p of deskPages()) {
        if (!OPEN_TO_IT.includes(p.path)) {
          expect(p.mayOpen(it_), `${p.id} it`).toBe(false);
        }
        if (!OPEN_TO_READ_ONLY.includes(p.path)) {
          expect(p.mayOpen(ro), `${p.id} read-only`).toBe(false);
        }
      }
    });
  it("an item id is `<path>.<ref>` and nothing else", () => {
    expect(parseDeskItem("landing.emp-009"))
      .toEqual({ path: "landing", ref: "emp-009" });
    expect(parseDeskItem("landing")).toBeNull();
    expect(parseDeskItem(".x")).toBeNull();
    expect(pageByPath("landing")?.id).toBe("desk-landing");
  });
});
