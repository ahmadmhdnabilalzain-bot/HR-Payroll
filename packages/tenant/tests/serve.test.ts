import { describe, expect, it } from "vitest";
import {
  PACKS,
  publicView,
  resolveStored,
  versionSource,
  type StoredProfile,
  type StoredTenant,
  type StoredVersion,
} from "../src";

/**
 * Serving a stored tenant (spec step 11): the profile row, the stored
 * versions and the company record resolve to one config on the shipped
 * layers. Pure: no database.
 */
const company = { name: "Example Company LLC", nameAr: null };
const profile = (over: Partial<StoredProfile> = {}): StoredProfile => ({
  sector: "sme", subProfile: null, kind: "production", baseVersion: "1",
  sectorVersion: "1", wpsRoute: "required", ...over });
const backfill: StoredVersion = { version: 1, digest: "backfill",
  pack: {} };
const change = (version: number, route: string): StoredVersion => ({
  version, digest: `sha256-${"d".repeat(64)}`,
  pack: { config: { "payroll.wps": route }, source: "route-change" } });
const packVersion = (version: number, id: string): StoredVersion => {
  const p = PACKS[id]!;
  return { version, digest: p.digest, pack: p };
};
const stored = (over: Partial<StoredTenant> = {}): StoredTenant => ({
  company, profile: profile(), versions: [backfill], ...over });

describe("version shapes", () => {
  it("knows the three shapes and refuses any other", () => {
    expect(versionSource(backfill)).toBe("backfill");
    expect(versionSource(change(2, "excluded"))).toBe("route-change");
    expect(versionSource(packVersion(2, "najma"))).toBe("pack");
    expect(versionSource({ version: 3, digest: "x", pack: { a: 1 } }))
      .toBeNull();
    expect(versionSource({ version: 3, digest: "x", pack: [] }))
      .toBeNull();
    // A route change that carries anything else is not one.
    expect(versionSource({ version: 3, digest: "x", pack: {
      source: "route-change", config: { "payroll.wps": "excluded",
        "identity.name": "X" } } })).toBeNull();
  });
});

describe("resolveStored", () => {
  it("no profile: the first-company default, marked unset", () => {
    const r = resolveStored({ company, profile: null, versions: [] });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.profileSet).toBe(false);
    expect(r.current).toBeNull();
    expect(r.config.payroll.wps).toBe("required");
    expect(r.config.sector.profile).toBe("sme");
    expect(r.config.identity.name).toBe(company.name);
    expect(r.config.words.employer).toBe(company.name);
  });

  it("the profile row's route wins over any stored pack", () => {
    for (const route of ["required", "excluded", "unconfirmed"] as const) {
      const r = resolveStored(stored({ profile: profile({ wpsRoute: route }),
        versions: [backfill, change(2, route)] }));
      expect(r.ok && r.config.payroll.wps).toBe(route);
      expect(r.ok && r.current).toMatchObject({ version: 2,
        source: "route-change" });
    }
  });

  it("a stored pack resolves on the layers it extends", () => {
    const r = resolveStored(stored({
      profile: profile({ sector: "insurer", wpsRoute: "unconfirmed" }),
      versions: [packVersion(1, "najma")] }));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.config.sector.profile).toBe("insurer");
    expect(r.config.words.theEmployer).toBe("the insurer");
    expect(r.config.modules["commissions"]?.enabled).toBe(true);
    expect(r.clientPackId).toBe("najma-demo");
    expect(r.current?.source).toBe("pack");
  });

  it("a route change after a pack keeps the pack's other values", () => {
    const r = resolveStored(stored({
      profile: profile({ sector: "insurer", wpsRoute: "excluded" }),
      versions: [packVersion(1, "najma"), change(2, "excluded")] }));
    expect(r.ok && r.config.payroll.wps).toBe("excluded");
    expect(r.ok && r.config.words.theEmployer).toBe("the insurer");
  });

  it("the company record names the company, and the employer word " +
    "follows it only when the pack let it", () => {
    const r = resolveStored(stored({
      profile: profile({ sector: "insurer" }),
      versions: [packVersion(1, "najma")] }));
    expect(r.ok && r.config.identity.name).toBe(company.name);
    expect(r.ok && r.config.words.employer).toBe(company.name);
    const other = { ...PACKS["najma"]! };
    const custom = resolveStored(stored({
      profile: profile({ sector: "insurer" }),
      versions: [{ version: 1, digest: other.digest, pack: other }],
      company: { name: "Renamed LLC", nameAr: null } }));
    expect(custom.ok && custom.config.identity.name).toBe("Renamed LLC");
  });

  it("the sub-profile and the kind come from the profile row", () => {
    const r = resolveStored(stored({
      profile: profile({ subProfile: "construction", kind: "sandbox" }) }));
    expect(r.ok && r.config.sector.subProfile).toBe("construction");
    expect(r.ok && r.config.kind).toBe("sandbox");
  });

  it("an unshipped layer version is an error, not a fallback", () => {
    for (const p of [profile({ baseVersion: "9" }),
      profile({ sectorVersion: "9" })]) {
      const r = resolveStored(stored({ profile: p }));
      expect(r.ok).toBe(false);
    }
  });

  it("an unknown stored shape, a changed pack or the wrong sector are " +
    "errors", () => {
    expect(resolveStored(stored({ versions: [backfill,
      { version: 2, digest: "x", pack: { surprise: true } }] })).ok)
      .toBe(false);
    const tampered = { ...PACKS["najma"]!, digest: `sha256-${"0".repeat(64)}` };
    expect(resolveStored(stored({
      profile: profile({ sector: "insurer" }),
      versions: [{ version: 1, digest: tampered.digest, pack: tampered }],
    })).ok).toBe(false);
    // The pack extends the insurer layer; the profile says another.
    expect(resolveStored(stored({
      versions: [packVersion(1, "najma")] })).ok).toBe(false);
  });
});

describe("the small view", () => {
  it("holds words, modules and the route, and nothing sensitive", () => {
    const r = resolveStored(stored({
      profile: profile({ sector: "insurer", wpsRoute: "unconfirmed" }),
      versions: [packVersion(1, "najma")] }));
    if (!r.ok) throw new Error("did not resolve");
    const v = publicView(r.config);
    expect(Object.keys(v).sort()).toEqual(["kind", "modules", "name",
      "nameAr", "sector", "subProfile", "words", "wordsAr", "wpsRoute"]);
    expect(v.modules["commissions"]).toEqual({ enabled: true, flags: {} });
    expect(JSON.stringify(v)).not.toMatch(/ipAllowList|secretRef/);
  });
});
