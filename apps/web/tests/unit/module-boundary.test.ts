import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COMMERCIAL_IDS } from "./helpers/optional-ids";
import {
  REPO, edgesOf, moduleOf, readRepo, realEdges, sourceFiles,
  type Edge,
} from "./helpers/import-graph";

/**
 * The import boundary (commercial modules contract, rules 1 to 3 and 9):
 *  1. core never imports an optional module;
 *  2. optional modules reach each other only from a `ports.ts`;
 *  3. the commercial folders come from COMMERCIAL_IDS, so a new one is
 *     scanned the day it appears.
 * The scan is a plain regex over import, export-from and import().
 */

/** Core folders of apps/web/src, by group. Everything NOT optional is
 * checked as core; this list is the documented intent and is checked
 * to still exist, so a rename cannot leave it stale. */
const CORE_FOLDERS = [
  // Finance side: the books, suppliers, bank matching, reports.
  "ledger", "payables", "recon", "reports", "otherpay", "payfx",
  // Pay run and people.
  "pay", "payrun", "people", "absence", "timeoff", "time",
  // Shell, navigation, home and the module kernel.
  "shell", "nav", "home", "kernel", "setup", "views.tsx",
  // Shared plumbing every module may use.
  "audit", "item", "session", "ui", "demo", "tenant", "i18n", "lib",
  "components", "clock", "theme", "prefs", "pdf", "config.ts",
];

/** Existing optional modules (sector gated or switchable), apart from
 * the commercial ids. fleet and okr have a module.ts and are switched
 * in Setup, but core already reaches into them: see KNOWN_EXCEPTIONS. */
const EXISTING_OPTIONAL = ["commissions", "labour", "regulated-roles",
  "fleet", "okr"];

const OPTIONAL: readonly string[] = [...COMMERCIAL_IDS,
  ...EXISTING_OPTIONAL];

/** The optional module a key belongs to: "crm" for web `crm` and for
 * `pkg/contract/crm`; "" when the key is not an optional module. */
export function optionalOf(key: string): string {
  const last = key.startsWith("pkg/") ? key.split("/")[2] ?? "" : key;
  return OPTIONAL.includes(last) ? last : "";
}

export interface Violation { file: string; from: string; to: string;
  rule: string }

/** The few core files that may name an optional module by design:
 * the posting hook (ledger/books.ts and derive.ts import only
 * `<module>/postings`, contract rule 4), the API route file that
 * registers a module's own routes, and a package barrel that re-exports
 * a module's public entry. The removal kit strips each in one line. */
export function allowedCoreEdge(e: Edge, to: string): boolean {
  const hook = /^apps\/web\/src\/ledger\/(books|derive)\.ts$/;
  if (hook.test(e.file) && (e.spec.endsWith(`${to}/postings`) ||
    e.spec.endsWith(`${to}/ports`))) return true;
  // The adapter folder is where two optional modules meet (wiring map).
  if (e.file.startsWith("apps/web/src/wiring/")) return true;
  if (e.file === `packages/api/src/routes/${to}.ts`) return true;
  return /^packages\/[\w-]+\/src\/index\.ts$/.test(e.file);
}

/** The pure rule check, used on the real tree and on fixtures. */
export function violations(edges: readonly Edge[]): Violation[] {
  const out: Violation[] = [];
  for (const e of edges) {
    const to = optionalOf(e.to);
    if (!to) continue;
    const from = optionalOf(e.from);
    if (!from && allowedCoreEdge(e, to)) continue;
    if (!from) {
      out.push({ file: e.file, from: e.from, to, rule: "core" });
    } else if (from !== to && !e.file.endsWith("/ports.ts")) {
      out.push({ file: e.file, from, to, rule: "ports" });
    }
  }
  return out;
}

/**
 * Pre-existing REAL violations, tolerated until fixed. Each is checked
 * to be still real below, so the list only shrinks. Rule "core": a core
 * file imports an optional module.
 */
export const KNOWN_EXCEPTIONS: readonly
  { from: string; to: string; reason: string }[] = [
  { from: "apps/web/src/desk/fuel/model.ts", to: "fleet",
    reason: "fuel desk reads vehicle records; needs a fleet port" },
  { from: "apps/web/src/intel/governance/RoutingPage.tsx", to: "okr",
    reason: "routing page lists OKR owners; needs an okr port" },
  { from: "apps/web/src/intel/governance/model.ts", to: "okr",
    reason: "governance model counts objectives; needs an okr port" },
  { from: "apps/web/src/intel/ops/oneone.ts", to: "okr",
    reason: "one to one notes quote objectives; needs an okr port" },
  { from: "apps/web/src/item/resolve-work.ts", to: "okr",
    reason: "item resolver for okr links; move into okr/module.ts" },
  { from: "apps/web/src/nav/areas/fleet.ts", to: "fleet",
    reason: "nav area file lives in nav; move into fleet/module.ts" },
  { from: "apps/web/src/nav/areas/okr.ts", to: "okr",
    reason: "nav area file lives in nav; move into okr/module.ts" },
  { from: "apps/web/src/shell/CompanyStatus.tsx", to: "okr",
    reason: "status strip shows OKR health; needs an okr port" },
  { from: "apps/web/src/desk/cashflow/demo-adapter.ts", to: "sales",
    reason: "cash-flow desk idea reads sales receivables; needs a port" },
  { from: "apps/web/src/desk/hiroi/demo-adapter.ts", to: "sales",
    reason: "hire-ROI desk idea reads sales figures; needs a port" },
  { from: "apps/web/src/desk/quota/model.ts", to: "sales",
    reason: "quota desk idea reads sales targets; needs a port" },
  { from: "apps/web/src/ux/people/Onion.tsx", to: "okr",
    reason: "people onion view reads OKR records; needs an okr port" },
  { from: "apps/web/src/ux/people/board.ts", to: "okr",
    reason: "people board reads OKR records; needs an okr port" },
  { from: "apps/web/src/accountant/sample.ts", to: "okr",
    reason: "accountant sample data quotes OKR records" },
  { from: "apps/web/src/it/ItAskForm.tsx", to: "fleet",
    reason: "IT ask form lists fleet vehicles; needs a fleet port" },
  { from: "apps/web/src/monitor/model.ts", to: "okr",
    reason: "monitor model reads OKR records; needs an okr port" },
  { from: "apps/web/src/schedule/notes.ts", to: "okr",
    reason: "schedule notes read OKR records; needs an okr port" },
  { from: "apps/web/src/settle-difc/model.ts", to: "okr",
    reason: "settlement model reads OKR records; needs an okr port" },
  { from: "apps/web/src/shell/records.ts", to: "sales",
    reason: "shell records search lists sales documents; needs a port" },
];

const known = (v: Violation): boolean => KNOWN_EXCEPTIONS.some(
  (k) => k.from === v.file && k.to === v.to);
const show = (v: Violation): string =>
  `${v.file} (${v.from}) -> ${v.to} [${v.rule}]`;

const FINANCE_INTERNALS = ["ledger", "payables", "recon", "payroll"];

/** Rule 4: a package folder named for a commercial id keeps to public
 * entry points: no `@payroll/<p>/deep/path`, and no relative reach into
 * another folder of its own package. */
export function packageLeaks(edges: readonly Edge[]): string[] {
  const out: string[] = [];
  for (const e of edges) {
    if (!e.from.startsWith("pkg/") || !optionalOf(e.from)) continue;
    const own = optionalOf(e.from);
    const deep = /^@payroll\/[\w-]+\/./.test(e.spec) &&
      !e.spec.endsWith(`/${own}`);
    // Platform plumbing (db, audit, http, tenant) is shared; the books
    // and payroll internals of other folders are not.
    const sibling = e.spec.startsWith(".") && e.to !== e.from &&
      FINANCE_INTERNALS.some((f) => e.spec.includes(`/${f}/`));
    if (deep || sibling) out.push(`${e.file} -> ${e.spec}`);
  }
  return out;
}

const edges = realEdges();

describe("import boundary on the real source", () => {
  const all = violations(edges);

  it("scans a real tree (not vacuous)", () => {
    expect(sourceFiles().length).toBeGreaterThan(500);
    expect(edges.length).toBeGreaterThan(5000);
  });

  it("the core folder list still names real folders", () => {
    for (const f of CORE_FOLDERS) {
      expect(existsSync(join(REPO, "apps/web/src", f)), f).toBe(true);
    }
    for (const id of EXISTING_OPTIONAL) {
      expect(existsSync(join(REPO, "apps/web/src", id, "module.ts")),
        id).toBe(true);
    }
  });

  it("core never imports an optional module (rule 1)", () => {
    const bad = all.filter((v) => v.rule === "core" && !known(v));
    expect(bad.map(show)).toEqual([]);
  });

  it("optional modules meet only in ports.ts (rule 2)", () => {
    const bad = all.filter((v) => v.rule === "ports");
    expect(bad.map(show)).toEqual([]);
  });

  it("every known exception is still a real violation", () => {
    const real = all.filter((v) => v.rule === "core");
    const stale = KNOWN_EXCEPTIONS.filter((k) => !real.some(
      (v) => v.file === k.from && v.to === k.to));
    expect(stale.map((k) => `${k.from} -> ${k.to}`)).toEqual([]);
  });

  it("books.ts and derive.ts import only <module>/postings or ports", () => {
    for (const f of ["books.ts", "derive.ts"]) {
      const path = `apps/web/src/ledger/${f}`;
      if (!existsSync(join(REPO, path))) continue;
      const bad = edgesOf(path, readRepo(path))
        .filter((e) => optionalOf(e.to) && !/\/(postings|ports)$/.test(e.spec));
      expect(bad.map((e) => e.spec), path).toEqual([]);
    }
  });

  it("nothing outside wiring imports an adapter (wiring map)", () => {
    const bad = edges.filter((e) => e.to === "wiring" &&
      e.from !== "wiring").map((e) => `${e.file} -> ${e.spec}`);
    expect(bad).toEqual([]);
  });

  it("every commercial folder that exists is scanned (rule 3)", () => {
    const folders = new Set(edges.map((e) => e.from));
    for (const id of COMMERCIAL_IDS) {
      const dir = join(REPO, "apps/web/src", id);
      if (existsSync(dir)) expect(folders.has(id), id).toBe(true);
    }
  });

  it("package folders named for a module keep to public entry points",
    () => {
      // Skipped by design when no packages/*/src/<commercial id> exists.
      expect(packageLeaks(edges)).toEqual([]);
    });
});

describe("the scanner catches what it should (fixtures)", () => {
  const web = (p: string): string => `apps/web/src/${p}`;

  it("flags core importing an optional module", () => {
    const e = edgesOf(web("ledger/derive.ts"),
      'import { x } from "../crm/model";');
    expect(violations(e)).toEqual([{ file: web("ledger/derive.ts"),
      from: "ledger", to: "crm", rule: "core" }]);
  });

  it("flags export-from and dynamic import too", () => {
    const e = edgesOf(web("shell/Bar.tsx"),
      'export * from "../stock/a";\nconst m = import("../sales/b");');
    expect(violations(e).map((v) => v.to)).toEqual(["stock", "sales"]);
  });

  it("passes a clean core file and library imports", () => {
    const e = edgesOf(web("ledger/state.ts"),
      'import { a } from "./books";\nimport "react";\n' +
      'import { b } from "../payables/model";');
    expect(violations(e)).toEqual([]);
  });

  it("flags optional to optional outside ports.ts", () => {
    const e = edgesOf(web("sales/quote.ts"),
      'import type { Stock } from "../stock/types";');
    expect(violations(e).map((v) => v.rule)).toEqual(["ports"]);
  });

  it("allows optional to optional inside ports.ts", () => {
    const e = edgesOf(web("sales/ports.ts"),
      'import type { Stock } from "../stock/types";');
    expect(violations(e)).toEqual([]);
  });

  it("lets an optional module import core and itself", () => {
    const e = edgesOf(web("crm/lead.ts"),
      'import { m } from "../ledger/money";\nimport { n } from "./x";');
    expect(violations(e)).toEqual([]);
  });

  it("sees package sub folders and deep paths", () => {
    const f = "packages/contract/src/crm/lead.ts";
    expect(moduleOf(f)).toBe("pkg/contract/crm");
    const e = edgesOf(f, 'import { a } from "@payroll/engine/src/pay";\n' +
      'import { c } from "../ledger/types";');
    expect(packageLeaks(e)).toHaveLength(2);
    const ok = edgesOf(f, 'import { d } from "../db/db";\n' +
      'import { x } from "@payroll/engine/crm";');
    expect(packageLeaks(ok)).toEqual([]);
    const bad = edgesOf("packages/api/src/ledger/post.ts",
      'import { c } from "../../../contract/src/crm/lead";');
    expect(violations(bad)).toEqual([{
      file: "packages/api/src/ledger/post.ts", from: "pkg/api/ledger",
      to: "crm", rule: "core" }]);
  });
});
