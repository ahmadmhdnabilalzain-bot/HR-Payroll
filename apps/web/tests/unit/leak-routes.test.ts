import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync }
  from "node:fs";
import { resolve } from "node:path";
import { PACKS, resolvePack } from "@payroll/tenant";
import { describe, expect, it } from "vitest";
import { B6_OFF, type B6On, mirrorB6 } from "../../src/b6/gate";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type Role } from "../../src/demo/state";
import { registry } from "../../src/kernel/registry";
import { mirrorXtra, resetXtra } from "../../src/engage/xtra/mirror";
import { mirrorHireplus, resetHireplus, type HirePlusOn }
  from "../../src/hireplus/mirror";
import { mirrorFin, resetFin } from "../../src/finswitch/mirror";
import { areasFor, mayOpen, routeOf } from "../../src/nav/registry";
import { GRANTS, type Seat } from "../../src/nav/seats";
import { B8_FEATURE_IDS, FEATURE_OFF, mirrorFeatures, resetFeatures,
  type FeatureOn } from "../../src/feature-switch/mirror";
import { mirrorPerf, PERF_IDS, type PerfOn, resetPerf }
  from "../../src/perf/switches/mirror";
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
/** Routes of the C4 switches (sso, webhooks, notices): c4.json. */
/** The six hiring switches, all on (their routes are in ON_DIR too). */
const HIRE_ALL_ON: HirePlusOn = { stages: true, internal: true,
  boards: true, video: true, tags: true, verifylink: true };
/** The modules that own the hiring extras' pages (their own files). */
const HIRE_MODS = ["candtags", "hirestages", "internaljobs", "jobboards",
  "verifyorders"];
const C4_ON = ["#/setup/access/sso", "#/setup/connections/events",
  "#/setup/connections/hooks/new", "#/notify-email/", "#/notify-cards"];
const ALL_ON: TalentOn = { assess: true, verify: true, succession: true,
  payprop: true, succext: true, devplan: true };
/** The four B6 time switches (and the board), all on. */
const B6_ALL_ON: B6On = { readers: true, location: true, streaks: true,
  board: true, mileage: true };
/** The B6 page sections: their routes are the switched-on B6 file. */
const B6_SECTIONS = ["b6", "readers", "trail", "streaks", "mileage"];
const isB6Route = (h: string): boolean => B6_SECTIONS.some((x) =>
  h === `#/${x}` || h.startsWith(`#/${x}/`));
/** The four performance extras (improvement plans, feedback, competency,
 * values), all on: the leak scan switches them on before it walks them. */
const PERF_ALL: PerfOn = Object.fromEntries(
  PERF_IDS.map((id) => [id, true])) as PerfOn;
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
/** The routes that open only with the finance switches on
 * (`leak-routes.on/finance-switch.json`). */
const FIN_ON_DIR = resolve(process.cwd(), "e2e/leak-routes.on");
/** The pages those switches open; the seats that may open them are the
 * ones that may open the switch's own page (HR and the GM). */
const FIN_PAGES = ["#/filedrop", "#/einvx", "#/setup/connectors"];

/** The finance pages a seat opens only once the three switches are on:
 * the switched-off walk is taken first, so only the new routes count. */
function finOnRoutes(seat: Seat): string[] {
  const off = new Set(routesOf(seat).map(([h]) => h));
  mirrorFin({ connectors: true, filedrop: true, einvx: true });
  try {
    return routesOf(seat).map(([h]) => h).filter((h) => !off.has(h) &&
      FIN_PAGES.some((p) => h === p || h.startsWith(p + "/")));
  } finally {
    resetFin();
  }
}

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

/** The routes of the B8 features, with every B8 switch on. */
function routesOfB8(role: Seat): [string, string | null][] {
  mirrorFeatures({ ...FEATURE_OFF, ...Object.fromEntries(
    B8_FEATURE_IDS.map((f) => [f, true])) } as typeof FEATURE_OFF);
  try {
    return routesOfNow(role, true);
  } finally {
    resetFeatures();
  }
}

/** The B8 page prefix, and the file its routes are walked from. */
const B8_FILE: [string, string][] = [
  ["#/directory-sync", "b8-directory-sync"],
  ["#/notice-channels", "b8-notice-channels"],
  ["#/esign-provider", "b8-esign-provider"],
];

/** Every route a role may open: the registry's areas, plus a few
 * record pages that no area names, kept only if the guard lets in. The
 * second part says which area gave the route (null: none did). `on`
 * turns on the switched-on sets (talent, hiring, B6, B3, B8, C4,
 * performance); `geo` turns on the geofence feature alone. Both off by
 * default. */
function routesOf(role: Seat, on = false, geo = false):
  [string, string | null][] {
  if (on) {
    mirrorHireplus(HIRE_ALL_ON);
    mirrorTalent(ALL_ON);
    mirrorB6(B6_ALL_ON);
    // The B3 switches (pre-boarding, candidate portal, benefits), the B8
    // switches and the C4 switches (sso, webhooks, notices), all on.
    mirrorFeatures({ ...B3_ON, ...Object.fromEntries(
      B8_FEATURE_IDS.map((f) => [f, true])), sso: true, webhooks: true,
      notices: true, geofence: geo });
    mirrorPerf(PERF_ALL);
  } else if (geo) {
    mirrorFeatures({ ...FEATURE_OFF, geofence: true });
  }
  try {
    return routesOfNow(role, on);
  } finally {
    resetHireplus();
    resetTalent();
    mirrorB6(B6_OFF);
    resetFeatures();
    resetPerf();
  }
}

/** Every route a role may open: the registry's areas, plus a few
 * record pages that no area names, kept only if the guard lets in. The
 * second part says which area gave the route (null: none did). */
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
    // The B6 switches page (HR and the General manager); its areas are
    // found through the registry when their switches are on.
    extra.push(hash("b6"));
    // Performance extras: the pages of each feature and their sub-pages.
    // A seat that may not open one drops it (mayOpen, below).
    extra.push(hash("perf-pip"),
      hash("perf-feedback"), hash("perf-feedback", ["give"]),
      hash("perf-feedback", ["ask"]), hash("perf-feedback", ["concerns"]),
      hash("perf-competency"), hash("perf-competency", ["gaps"]),
      hash("perf-competency", ["assess"]), hash("perf-competency", ["new"]),
      hash("perf-values"), hash("perf-values", ["manage"]),
      hash("perf-values", ["report"]));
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
  // The default walk, with the geofence switch off: its pages are not in
  // it. They are walked with the switch on in the switched-on files.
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

  it("the switched-on list is up to date (LEAK_ROUTES_WRITE=1 rewrites it)",
    () => {
      const onNow: Record<string, string[]> = {};
      for (const x of SEATS) {
        const rs = finOnRoutes(x.seat);
        if (rs.length > 0) onNow[x.name] = rs;
      }
      const file = resolve(FIN_ON_DIR, "finance-switch.json");
      if (process.env["LEAK_ROUTES_WRITE"] === "1") {
        mkdirSync(FIN_ON_DIR, { recursive: true });
        for (const f of readdirSync(FIN_ON_DIR)) rmSync(resolve(FIN_ON_DIR, f));
        writeFileSync(file, JSON.stringify(onNow, null, 1) + "\n");
      }
      expect(readdirSync(FIN_ON_DIR).sort()).toEqual(["finance-switch.json"]);
      expect(JSON.parse(readFileSync(file, "utf8"))).toEqual(onNow);
      // Only the seats that may open the switches' own page (HR, GM).
      for (const seat of Object.keys(onNow)) {
        const base = SEATS.find((x) => x.name === seat)!.seat.role;
        expect([seat, ["hr", "gm"].includes(base)])
          .toEqual([seat, true]);
      }
      // Walks every seat's routes: about 5 s on a loaded runner, so the
      // default 5 s limit made this fail by chance.
    }, 30_000);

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
        SEATS.map((x) => [x.name, routesOf(x.seat).map(([h]) => h)])));
    });

  // The work is proportional to the routes of every seat (the registry is
  // built and each seat's routes walked, file by file). Under a full
  // unit-suite run it took over 5 s, so this one test gets 20 s.
  it("the switched-on files hold exactly the routes that need a switch",
    () => {
      // The hiring pages go to their owning module's file; the rest as before.
      const hireOwner = new Map<string, string>();
      const onlyOn = Object.fromEntries(SEATS.map((x) => {
        const base = new Set(now[x.name] ?? []);
        const pairs = routesOf(x.seat, true, true);
        for (const [h, area] of pairs) {
          const m = area === null ? undefined : owner.get(area);
          if (m !== undefined && HIRE_MODS.includes(m) && !base.has(h)) {
            hireOwner.set(h, m);
          }
        }
        const talent = pairs.map(([h]) => h);
        const b8 = routesOfB8(x.seat).map(([h]) => h);
        return [x.name, [...talent, ...b8]
          .filter((h, i, all) => all.indexOf(h) === i && !base.has(h))];
      }));
      const parts: Record<string, Record<string, string[]>> = {};
      for (const [seat, list] of Object.entries(onlyOn)) {
        for (const h of list) {
          const hire = hireOwner.get(h);
          const b8 = B8_FILE.find(([p]) => h.startsWith(p));
          const m = hire !== undefined ? hire
            : b8 !== undefined ? b8[1]
            : isB6Route(h) ? "b6"
            : C4_ON.some((p) => h.startsWith(p)) ? "c4"
            : h.startsWith("#/talent-devplan") ? "talentx-devplan"
            : h.startsWith("#/acct-split") || h.startsWith("#/bankchan/status")
              ? "pay-extras"
            : h.startsWith("#/perf-") ? "perf"
            : h.startsWith("#/preboarding") ? "b3-preboarding"
            : h.startsWith("#/candidate")
              || h.startsWith("#/item/rec-candidate") ? "b3-candidate"
            : h.startsWith("#/benefits") ? "b3-benefits"
            : h.startsWith("#/time-off/work-sites") ||
              h.startsWith("#/time-off/geofence-review") ? "geofence"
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
      // The pay-extras file (acct-split and bank status) is derived from
      // module switches this walk cannot turn on; it is checked below.
      const PAY_EXTRAS = "pay-extras";
      expect(readdirSync(ON_DIR).sort())
        .toEqual([...Object.keys(parts), PAY_EXTRAS]
          .map((m) => `${m}.json`).sort());
      for (const [m, p] of Object.entries(parts)) {
        expect(JSON.parse(readFileSync(resolve(ON_DIR, `${m}.json`),
          "utf8"))).toEqual(p);
      }
      const pay = JSON.parse(readFileSync(resolve(ON_DIR,
        `${PAY_EXTRAS}.json`), "utf8")) as Record<string, string[]>;
      for (const list of Object.values(pay)) {
        for (const h of list) {
          expect(/^#\/(acct-split|bankchan\/status)/.test(h)).toBe(true);
        }
      }
      // The development plans must be walked with their switch on, and
      // so must the B6 pages (the readers, trail, streaks and mileage).
      expect(Object.keys(parts)).toContain("talentx-devplan");
      expect(Object.keys(parts)).toContain("b6");
      expect(Object.keys(parts)).toContain("hirestages");
      // Each B8 feature's pages are walked with its switch on.
      for (const [, m] of B8_FILE) expect(Object.keys(parts)).toContain(m);
      expect(Object.keys(parts)).toContain("perf");
    }, 20_000);

  it("each file is a module of the registry, or core", () => {
    const ids = new Set(["core", ...registry().modules.map((m) => m.id)]);
    for (const f of readdirSync(DIR)) {
      expect([f, ids.has(f.replace(/\.json$/, ""))]).toEqual([f, true]);
    }
  });
});

/** The extras' routes with both Setup switches on, per seat. */
function xtraRoutesOf(): Record<string, string[]> {
  mirrorXtra({ polls: true, points: true });
  try {
    return Object.fromEntries(SEATS.map((x) => [x.name,
      routesOf(x.seat).filter(([, area]) => area !== null &&
        /^(polls|points)\./.test(area)).map(([h]) => h)]));
  } finally {
    resetXtra();
  }
}

describe("the switch-on route list of the Engagement extras", () => {
  const now = xtraRoutesOf();
  const file = resolve(process.cwd(), "e2e/leak-routes.x/xtra.json");

  it("is up to date (LEAK_ROUTES_WRITE=1 rewrites it)", () => {
    if (process.env["LEAK_ROUTES_WRITE"] === "1") {
      mkdirSync(resolve(file, ".."), { recursive: true });
      writeFileSync(file, JSON.stringify(now, null, 1) + "\n");
    }
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual(now);
  });

  it("is empty while the switches are off, so the default walks never see it",
    () => {
      const off = routesOf(SEATS[0]!.seat).filter(([, a]) => a !== null &&
        /^(polls|points)\./.test(a));
      expect(off).toEqual([]);
    });

  it("gives HR the poll builder and the rewards catalogue, no one else",
    () => {
      expect(now["hr"]).toContain("#/engage/poll-builder");
      expect(now["hr"]).toContain("#/engage/rewards");
      expect(now["employee"]).not.toContain("#/engage/poll-builder");
      expect(now["employee"]).not.toContain("#/engage/rewards");
      expect(now["manager"]).not.toContain("#/engage/rewards");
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
