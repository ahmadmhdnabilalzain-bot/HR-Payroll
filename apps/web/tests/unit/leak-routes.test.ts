import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync }
  from "node:fs";
import { resolve } from "node:path";
import { PACKS, resolvePack } from "@payroll/tenant";
import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type Role } from "../../src/demo/state";
import { registry } from "../../src/kernel/registry";
import { areasFor, mayOpen, routeOf } from "../../src/nav/registry";
import { GRANTS, type Seat } from "../../src/nav/seats";
import { FEATURE_OFF, mirrorFeatures, resetFeatures, type FeatureOn }
  from "../../src/feature-switch/mirror";
import { mirrorTalent, resetTalent, type TalentOn }
  from "../../src/talentx/switch/mirror";
import { setTenantConfig } from "../../src/tenant/tenant";
import { findMoney } from "../../src/ui/moneyScan";
import { MONEY_MASK, maskMoney } from "../../src/ui/mask";

const ROLES: readonly Role[] = ["hr", "gm", "manager", "employee", "it"];
/** The base roles, then each seat (a grant on its base role). */
const SEATS: { name: string; seat: Seat }[] = [
  ...ROLES.map((r) => ({ name: r, seat: { role: r, grants: [] } as Seat })),
  ...GRANTS.filter((g) => g.areas.length > 0 &&
    g.id !== "chairman_readonly")
    .map((g) => ({ name: g.id,
      seat: { role: g.baseRole, grants: [g.id] } as Seat })),
];
/** One file per module (`core.json` for routes no area names). */
const DIR = resolve(process.cwd(), "e2e/leak-routes.d");
/**
 * The routes behind the talent switches, one file per module: the
 * development plans (off by default) and the succession person, role and
 * pool pages (on by default, kept out of DIR so the golden walk never
 * changes). The leak scan switches them on before it walks them.
 */
const ON_DIR = resolve(process.cwd(), "e2e/leak-routes.s");
const ALL_ON: TalentOn = { assess: true, verify: true, succession: true,
  payprop: true, succext: true, devplan: true };
/** The B3 feature switches (feature-switch/mirror.ts), on in the same
 * pass: pre-boarding, the candidate portal and benefits. Their routes
 * live in leak-routes.s as b3-*.json. */
const B3_ON: FeatureOn = { ...FEATURE_OFF, preboarding: true,
  candidate: true, benefits: true };
/**
 * One file per other tenant (`najma.json`): that tenant's full list for
 * every seat, walked by the `?tenant=` pass of the leak scan and the
 * dead-click spec. Kept apart from `leak-routes.d`, which is the default
 * tenant's list and feeds the golden text, so a tenant's modules never
 * change what the golden text walks.
 */
const TENANT_DIR = resolve(process.cwd(), "e2e/leak-routes.t");
const TENANTS = ["najma", "mirsal", "elnilein"] as const;

/** `routesOf` for each seat while another tenant is set. */
function routesFor(tenant: (typeof TENANTS)[number]):
  Record<string, string[]> {
  const resolved = resolvePack(PACKS[tenant]!);
  if (!resolved.ok) throw new Error(JSON.stringify(resolved.problems));
  setTenantConfig(resolved.config);
  try {
    return Object.fromEntries(SEATS.map((x) => [x.name,
      routesOf(x.seat).map(([h]) => h)]));
  } finally {
    setTenantConfig(null);
  }
}

/** Every route a role may open: the registry's areas, plus a few
 * record pages that no area names, kept only if the guard lets in. The
 * second part says which area gave the route (null: none did). */
function routesOf(role: Seat, on = false): [string, string | null][] {
  if (on) {
    mirrorTalent(ALL_ON);
    mirrorFeatures(B3_ON);
  }
  try {
    return routesOfNow(role, on);
  } finally {
    resetTalent();
    resetFeatures();
  }
}

function routesOfNow(role: Seat, on: boolean): [string, string | null][] {
  const data = buildDemoData();
  const c = { data, state: { ...INITIAL, role: role.role,
    seatGrants: role.grants } };
  const hash = (s: string, rest: string[] = []): string =>
    "#/" + [s, ...rest].join("/");
  const out: [string, string | null][] = [["#/", null]];
  for (const a of areasFor(role)) {
    const r = routeOf(a, c);
    if (mayOpen(role, r)) out.push([hash(r.section, r.rest), a.id]);
  }
  const ids = data.employees().slice(0, 3).map((e) => e.id);
  const extra: string[] = [];
  for (const id of ids) {
    extra.push(hash("people", [id]), hash("people", [id, "payslip"]),
      hash("pay-run", ["settlements", id]));
  }
  extra.push(hash("pay-run", ["fix"]),
    hash("reports", ["inspection", "room"]));
  // A tab of the workforce module, not an area of its own (GCC pension).
  extra.push(hash("intel", ["pension"]), hash("intel", ["emirati-records"]),
    hash("intel", ["nafis"]));
  // Appraisals: the cycle's tabs and a review record (outcomes show pay).
  for (const tab of ["overview", "calibration", "outcomes", "reports"]) {
    extra.push(hash("people", ["growth", "appraisals", "cyc-2026-q4",
      tab]));
  }
  extra.push(hash("people", ["appraisal", "apr-cyc-2026-q4-emp-007"]));
  // The revenue forecast (money by month) and a project's budget page
  // (hours and cost by person): both show figures, so the scan walks them.
  extra.push(hash("forecast"), hash("projects", ["pj-credit"]));
  // The PRO's shared page: a link, no seat. Its figures must honour
  // Hide amounts too (src/pro/ProPortal.tsx), so the scan walks it.
  extra.push(hash("pro", [data.pro.token("pro-sample-row", 1)]));
  if (on) {
    // Development plans: the list, and one page per seeded plan.
    for (const id of ["emp-012", "emp-017", "emp-018", "emp-019"]) {
      extra.push(hash("talent-devplan", ["person", id]));
    }
    // Succession: the person, role and pool pages of the seed.
    extra.push(hash("talent-succession", ["person", "emp-012"]),
      hash("talent-succession", ["role", "head-of-corporate"]),
      hash("talent-succession", ["pool", "seed-10"]));
  }
  if (on) {
    // Pre-boarding: the joiner's private page and the candidate portal's
    // link page. Both tokens are well formed but unknown to the store,
    // so each page refuses (the walk sees the refusal, no figure).
    extra.push(hash("preboarding", ["join", `pre_${"0".repeat(32)}`]),
      hash("candidate", [`cand_${"0".repeat(32)}`]));
    // The candidate record, where HR issues the portal link (PortalLink).
    const cand = data.recruiting.candidates()[0];
    if (cand !== undefined) {
      extra.push(hash("item", ["rec-candidate", cand.id]));
    }
  }
  out.push(...extra.map((h): [string, string | null] => [h, null]));
  const seen = new Set<string>();
  return out.filter(([h]) => {
    if (seen.has(h)) return false;
    seen.add(h);
    const [section, ...rest] = h.replace(/^#\/?/, "").split("/");
    return h === "#/" || mayOpen(role, { section: section as never, rest });
  });
}

/** Area id to the module that registered it. */
function ownerOfAreas(): Map<string, string> {
  const owner = new Map<string, string>();
  for (const m of registry().modules) {
    for (const g of m.areas?.() ?? []) {
      for (const a of g.areas) owner.set(a.id, m.id);
    }
  }
  return owner;
}

describe("the route list the leak scan walks", () => {
  const pairs = Object.fromEntries(SEATS.map((x) => [x.name,
    routesOf(x.seat)]));
  const now = Object.fromEntries(Object.entries(pairs).map(([k, v]) =>
    [k, v.map(([h]) => h)]));
  const owner = ownerOfAreas();
  /** Module id to seat to routes: each route sits in one file. */
  const parts: Record<string, Record<string, string[]>> = {};
  for (const [seat, list] of Object.entries(pairs)) {
    for (const [h, area] of list) {
      const m = area === null ? "core" : owner.get(area) ?? "core";
      ((parts[m] ??= {})[seat] ??= []).push(h);
    }
  }

  it("is up to date (LEAK_ROUTES_WRITE=1 rewrites e2e/leak-routes.d)",
    () => {
      if (process.env["LEAK_ROUTES_WRITE"] === "1") {
        mkdirSync(DIR, { recursive: true });
        for (const f of readdirSync(DIR)) rmSync(resolve(DIR, f));
        for (const [m, p] of Object.entries(parts)) {
          writeFileSync(resolve(DIR, `${m}.json`),
            JSON.stringify(p, null, 1) + "\n");
        }
      }
      expect(readdirSync(DIR).sort())
        .toEqual(Object.keys(parts).map((m) => `${m}.json`).sort());
      for (const [m, p] of Object.entries(parts)) {
        expect(JSON.parse(readFileSync(resolve(DIR, `${m}.json`), "utf8")))
          .toEqual(p);
      }
    });

  it("the files together hold exactly the routes of every seat", () => {
    const union: Record<string, string[]> = {};
    for (const f of readdirSync(DIR)) {
      const p = JSON.parse(readFileSync(resolve(DIR, f), "utf8")) as
        Record<string, string[]>;
      for (const [seat, rs] of Object.entries(p)) {
        union[seat] = [...(union[seat] ?? []), ...rs];
      }
    }
    expect(Object.keys(union).sort()).toEqual(Object.keys(now).sort());
    for (const seat of Object.keys(now)) {
      expect([...(union[seat] ?? [])].sort()).toEqual([...(now[seat] ?? [])]
        .sort());
    }
  });

  it("each other tenant's list is up to date (same switch)", () => {
    for (const tenant of TENANTS) {
      const now = routesFor(tenant);
      const file = resolve(TENANT_DIR, `${tenant}.json`);
      if (process.env["LEAK_ROUTES_WRITE"] === "1") {
        mkdirSync(TENANT_DIR, { recursive: true });
        writeFileSync(file, JSON.stringify(now, null, 1) + "\n");
      }
      expect(JSON.parse(readFileSync(file, "utf8"))).toEqual(now);
    }
    expect(readdirSync(TENANT_DIR).sort())
      .toEqual(TENANTS.map((t) => `${t}.json`).sort());
  }, 120_000);

  it("the insurer's list holds its own routes and the others' do not",
    () => {
      const of = (t: string): string[] => (JSON.parse(readFileSync(
        resolve(TENANT_DIR, `${t}.json`), "utf8")) as Record<string,
        string[]>)["hr"] ?? [];
      expect(of("najma")).toContain("#/commissions/settings");
      expect(of("najma")).toContain("#/regulated-roles/list");
      expect(of("mirsal")).not.toContain("#/commissions/statements");
      // Sales commission is the default tenant's alone.
      expect(of("najma")).not.toContain("#/pay-run/commission");
      expect(of("mirsal")).not.toContain("#/pay-run/commission");
    });

  it("the client's list is the demo bank's own, with the bank's modules",
    () => {
      const of = (t: string): Record<string, string[]> => JSON.parse(
        readFileSync(resolve(TENANT_DIR, `${t}.json`), "utf8"));
      expect(of("elnilein")).toEqual(Object.fromEntries(
        SEATS.map((x) => [x.name, now[x.name]])));
    });

  it("the switched-on files hold exactly the routes that need a switch",
    () => {
      const onlyOn = Object.fromEntries(SEATS.map((x) => {
        const base = new Set(now[x.name] ?? []);
        return [x.name, routesOf(x.seat, true).map(([h]) => h)
          .filter((h) => !base.has(h))];
      }));
      const parts: Record<string, Record<string, string[]>> = {};
      for (const [seat, list] of Object.entries(onlyOn)) {
        for (const h of list) {
          const m = h.startsWith("#/talent-devplan")
            ? "talentx-devplan"
            : h.startsWith("#/preboarding") ? "b3-preboarding"
            : h.startsWith("#/candidate")
              || h.startsWith("#/item/rec-candidate") ? "b3-candidate"
            : h.startsWith("#/benefits") ? "b3-benefits"
            : "talentx-succession";
          ((parts[m] ??= {})[seat] ??= []).push(h);
        }
      }
      if (process.env["LEAK_ROUTES_WRITE"] === "1") {
        mkdirSync(ON_DIR, { recursive: true });
        for (const f of readdirSync(ON_DIR)) rmSync(resolve(ON_DIR, f));
        for (const [m, p] of Object.entries(parts)) {
          writeFileSync(resolve(ON_DIR, `${m}.json`),
            JSON.stringify(p, null, 1) + "\n");
        }
      }
      expect(readdirSync(ON_DIR).sort())
        .toEqual(Object.keys(parts).map((m) => `${m}.json`).sort());
      for (const [m, p] of Object.entries(parts)) {
        expect(JSON.parse(readFileSync(resolve(ON_DIR, `${m}.json`),
          "utf8"))).toEqual(p);
      }
      // The development plans must be walked with their switch on.
      expect(Object.keys(parts)).toContain("talentx-devplan");
    });

  it("each file is a module of the registry, or core", () => {
    const ids = new Set(["core", ...registry().modules.map((m) => m.id)]);
    for (const f of readdirSync(DIR)) {
      expect([f, ids.has(f.replace(/\.json$/, ""))]).toEqual([f, true]);
    }
  });
});

describe("the shared money finder", () => {
  it("flags a figure and passes the mask", () => {
    for (const t of ["AED 933,730.94", "د.إ 1,200", "933,730.94",
      "paid 12500 net", "1,000", "−AED 5", "AED 25"]) {
      expect([t, findMoney(t).length > 0]).toEqual([t, true]);
    }
    for (const t of [MONEY_MASK, "Amount (AED)", "27 Oct 2026", "2.4%",
      "22.5 days", "31 people", "Page 2 of 40", "emp-0001"]) {
      expect([t, findMoney(t)]).toEqual([t, []]);
    }
  });

  it("maskMoney leaves nothing the finder flags", () => {
    const t = "Net AED 933,730.94 and 4,950.00, +AED 5.00 or AED 1,000.";
    expect(findMoney(maskMoney(t))).toEqual([]);
  });
});
